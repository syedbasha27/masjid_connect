"""
Salah scanning and validation endpoints.
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from datetime import datetime
from typing import Optional

from firebase_config import db
from utils.prayer_validator import detect_active_salah
from utils.week_calculator import get_week_cycle_id, get_day_key
from utils.badge_engine import check_and_award_badges
from firebase_admin import firestore


router = APIRouter(prefix="/api/salah", tags=["salah"])


class ScanRequest(BaseModel):
    userId: str
    masjidId: str
    scanTimestamp: str  # ISO format
    userLat: float
    userLng: float


@router.post("/scan")
async def scan_salah(request: ScanRequest):
    """
    Handle QR scan for salah marking.
    
    Logic:
    1. Verify user belongs to this masjid
    2. Fetch prayer times for today
    3. Detect which salah window is active
    4. Check for duplicate scan
    5. Create salahLog
    6. Update user stats and campaign rankings
    7. Award badges
    """
    try:
        # Parse scan timestamp
        scan_time = datetime.fromisoformat(request.scanTimestamp.replace('Z', '+00:00'))
        
        # Get user document
        user_ref = db.collection("users").document(request.userId)
        user_doc = user_ref.get()
        
        if not user_doc.exists:
            raise HTTPException(status_code=404, detail="User not found")
        
        user_data = user_doc.to_dict()
        
        # Verify user belongs to this masjid
        if user_data.get("masjidId") != request.masjidId:
            raise HTTPException(status_code=403, detail="Wrong masjid")
        
        # Get masjid document
        masjid_ref = db.collection("masjids").document(request.masjidId)
        masjid_doc = masjid_ref.get()
        
        if not masjid_doc.exists:
            raise HTTPException(status_code=404, detail="Masjid not found")
        
        masjid_data = masjid_doc.to_dict()
        coords = masjid_data.get("coordinates", {})
        
        # Fetch prayer times
        today = scan_time.strftime("%Y-%m-%d")
        cache_key = f"{request.masjidId}_{today}"
        
        cache_doc = db.collection("prayerTimeCache").document(cache_key).get()
        
        if cache_doc.exists:
            prayer_times = {
                "Fajr": cache_doc.to_dict().get("fajr"),
                "Dhuhr": cache_doc.to_dict().get("dhuhr"),
                "Asr": cache_doc.to_dict().get("asr"),
                "Maghrib": cache_doc.to_dict().get("maghrib"),
                "Isha": cache_doc.to_dict().get("isha")
            }
        else:
            lat = coords.get("lat")
            lng = coords.get("lng")
            if not lat or not lng:
                raise HTTPException(status_code=400, detail="Masjid coordinates not set and prayer times not cached")
            
            from routers.prayer_times import fetch_prayer_times
            prayer_data = await fetch_prayer_times(lat, lng)
            if prayer_data:
                prayer_times = {
                    "Fajr": prayer_data.get("Fajr"),
                    "Dhuhr": prayer_data.get("Dhuhr"),
                    "Asr": prayer_data.get("Asr"),
                    "Maghrib": prayer_data.get("Maghrib"),
                    "Isha": prayer_data.get("Isha")
                }
                # Cache it
                db.collection("prayerTimeCache").document(cache_key).set({
                    "masjidId": request.masjidId,
                    "date": today,
                    "fajr": prayer_times["Fajr"],
                    "dhuhr": prayer_times["Dhuhr"],
                    "asr": prayer_times["Asr"],
                    "maghrib": prayer_times["Maghrib"],
                    "isha": prayer_times["Isha"],
                    "fetchedAt": datetime.utcnow()
                })
            else:
                raise HTTPException(status_code=500, detail="Prayer times not available and failed to fetch")
        
        # Detect active salah
        active_salah = detect_active_salah(scan_time, prayer_times)
        
        if not active_salah:
            raise HTTPException(status_code=400, detail="Not a salah time right now")
        
        # Check for duplicate scan (same user, same salah, same day, same masjid)
        day_key = get_day_key(scan_time)
        
        existing_logs = db.collection("salahLogs")\
            .where("userId", "==", request.userId)\
            .where("masjidId", "==", request.masjidId)\
            .where("salatName", "==", active_salah)\
            .where("dayKey", "==", day_key)\
            .stream()
        
        for _ in existing_logs:
            raise HTTPException(status_code=400, detail=f"{active_salah} already marked today")
        
        # Create salah log
        week_cycle = get_week_cycle_id(scan_time)
        
        salah_log = {
            "userId": request.userId,
            "masjidId": request.masjidId,
            "salatName": active_salah,
            "timestamp": scan_time,
            "weekCycleId": week_cycle,
            "dayKey": day_key,
            "isValid": True
        }
        
        # Save to Firestore
        db.collection("salahLogs").add(salah_log)
        
        # Update user lifetime count
        user_ref.update({
            "lifetimePrayerCount": firestore.Increment(1)
        })
        
        # Get updated lifetime count
        updated_user = user_ref.get().to_dict()
        lifetime_count = updated_user.get("lifetimePrayerCount", 0)
        
        # Update weekly campaign rankings
        campaign_id = f"{request.masjidId}_{week_cycle}"
        campaign_ref = db.collection("weeklyCampaigns").document(campaign_id)
        
        campaign_doc = campaign_ref.get()
        
        if not campaign_doc.exists:
            # Create new campaign
            from utils.week_calculator import get_friday_to_friday_range
            friday_start, thursday_end = get_friday_to_friday_range(scan_time)
            
            new_campaign = {
                "masjidId": request.masjidId,
                "weekCycleId": week_cycle,
                "startDate": friday_start,
                "endDate": thursday_end,
                "isActive": True,
                "rankings": [{
                    "userId": request.userId,
                    "fullName": user_data.get("fullName"),
                    "count": 1,
                    "rank": 1
                }],
                "topThree": [],
                "totalParticipants": 1,
                "finalizedAt": None
            }
            campaign_ref.set(new_campaign)
            week_count = 1
            current_rank = 1
        else:
            # Update existing campaign
            campaign_data = campaign_doc.to_dict()
            rankings = campaign_data.get("rankings", [])
            
            # Find or create user in rankings
            user_rank = None
            for rank in rankings:
                if rank["userId"] == request.userId:
                    user_rank = rank
                    break
            
            if user_rank:
                user_rank["count"] += 1
            else:
                user_rank = {
                    "userId": request.userId,
                    "fullName": user_data.get("fullName"),
                    "count": 1
                }
                rankings.append(user_rank)
            
            # Re-sort and assign ranks
            rankings.sort(key=lambda x: x["count"], reverse=True)
            for idx, rank in enumerate(rankings, 1):
                rank["rank"] = idx
            
            # Update campaign
            campaign_ref.update({
                "rankings": rankings,
                "totalParticipants": len(rankings)
            })
            
            week_count = user_rank["count"]
            current_rank = user_rank["rank"]
        
        # Check and award badges
        newly_earned = check_and_award_badges(
            request.userId,
            db,
            new_salah_name=active_salah,
            user_lifetime_count=lifetime_count
        )
        
        return {
            "success": True,
            "salatName": active_salah,
            "lifetimeCount": lifetime_count,
            "weekCount": week_count,
            "currentRank": current_rank,
            "newBadges": newly_earned
        }
    
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
