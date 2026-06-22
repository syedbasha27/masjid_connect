"""
Prayer time endpoints.
"""
from fastapi import APIRouter, HTTPException
from datetime import datetime, timedelta
from typing import Optional
import httpx

from config import settings
from firebase_config import db


router = APIRouter(prefix="/api/prayer-times", tags=["prayer_times"])


PRAYER_METHODS = {
    # Expand as needed with country-specific methods
    "default": 2  # ISNA (Islamic Society of North America)
}


async def fetch_prayer_times(lat: float, lng: float, method: int = 2) -> dict:
    """
    Fetch prayer times from Aladhan API.
    """
    today = datetime.utcnow().strftime("%d-%m-%Y")
    
    async with httpx.AsyncClient() as client:
        try:
            response = await client.get(
                f"{settings.ALADHAN_API_BASE}/timings/{today}",
                params={
                    "latitude": lat,
                    "longitude": lng,
                    "method": method
                },
                timeout=10.0
            )
            
            if response.status_code == 200:
                data = response.json()
                return data.get("data", {}).get("timings", {})
            else:
                return None
        except Exception as e:
            print(f"Error fetching prayer times: {e}")
            return None


@router.get("/{masjid_id}")
async def get_prayer_times(masjid_id: str):
    """
    Get prayer times for a masjid.
    1. Check cache first
    2. If not cached, fetch from Aladhan API
    3. Cache the result
    """
    try:
        # Get masjid document
        masjid_doc = db.collection("masjids").document(masjid_id).get()
        
        if not masjid_doc.exists:
            raise HTTPException(status_code=404, detail="Masjid not found")
        
        masjid_data = masjid_doc.to_dict()
        coords = masjid_data.get("coordinates", {})
        lat = coords.get("lat")
        lng = coords.get("lng")
        
        if not lat or not lng:
            raise HTTPException(status_code=400, detail="Masjid coordinates not set")
        
        # Check cache
        today = datetime.utcnow().strftime("%Y-%m-%d")
        cache_key = f"{masjid_id}_{today}"
        
        cached_doc = db.collection("prayerTimeCache").document(cache_key).get()
        
        if cached_doc.exists:
            cached_data = cached_doc.to_dict()
            return {
                "date": cached_data.get("date"),
                "fajr": cached_data.get("fajr"),
                "dhuhr": cached_data.get("dhuhr"),
                "asr": cached_data.get("asr"),
                "maghrib": cached_data.get("maghrib"),
                "isha": cached_data.get("isha"),
                "cached": True
            }
        
        # Fetch from API
        prayer_times = await fetch_prayer_times(lat, lng)
        
        if not prayer_times:
            raise HTTPException(status_code=500, detail="Failed to fetch prayer times")
        
        # Extract times (Aladhan returns times like "04:30")
        cache_doc = {
            "masjidId": masjid_id,
            "date": today,
            "fajr": prayer_times.get("Fajr", ""),
            "dhuhr": prayer_times.get("Dhuhr", ""),
            "asr": prayer_times.get("Asr", ""),
            "maghrib": prayer_times.get("Maghrib", ""),
            "isha": prayer_times.get("Isha", ""),
            "fetchedAt": datetime.utcnow()
        }
        
        # Cache it
        db.collection("prayerTimeCache").document(cache_key).set(cache_doc)
        
        return {
            "date": today,
            "fajr": cache_doc["fajr"],
            "dhuhr": cache_doc["dhuhr"],
            "asr": cache_doc["asr"],
            "maghrib": cache_doc["maghrib"],
            "isha": cache_doc["isha"],
            "cached": False
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
