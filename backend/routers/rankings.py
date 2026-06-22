"""
Weekly rankings and leaderboard endpoints.
"""
from fastapi import APIRouter, HTTPException
from datetime import datetime
from typing import Optional

from firebase_config import db
from utils.week_calculator import get_week_cycle_id


router = APIRouter(prefix="/api/rankings", tags=["rankings"])


@router.get("/{masjid_id}")
async def get_current_rankings(masjid_id: str):
    """
    Get current weekly leaderboard for a masjid.
    """
    try:
        # Get current week
        week_cycle = get_week_cycle_id()
        campaign_id = f"{masjid_id}_{week_cycle}"
        
        campaign_doc = db.collection("weeklyCampaigns").document(campaign_id).get()
        
        if not campaign_doc.exists:
            return {
                "campaignId": campaign_id,
                "masjidId": masjid_id,
                "weekCycleId": week_cycle,
                "rankings": [],
                "topThree": [],
                "isActive": True,
                "isFinalized": False,
                "totalParticipants": 0
            }
        
        campaign_data = campaign_doc.to_dict()
        
        return {
            "campaignId": campaign_id,
            "masjidId": masjid_id,
            "weekCycleId": week_cycle,
            "startDate": campaign_data.get("startDate"),
            "endDate": campaign_data.get("endDate"),
            "rankings": campaign_data.get("rankings", []),
            "topThree": campaign_data.get("topThree", []),
            "isActive": campaign_data.get("isActive", True),
            "isFinalized": not campaign_data.get("isActive", True),
            "totalParticipants": campaign_data.get("totalParticipants", 0),
            "finalizedAt": campaign_data.get("finalizedAt")
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{masjid_id}/history")
async def get_ranking_history(masjid_id: str, limit: int = 10):
    """
    Get last N completed weekly campaigns for a masjid.
    """
    try:
        campaigns = db.collection("weeklyCampaigns")\
            .where("masjidId", "==", masjid_id)\
            .where("isActive", "==", False)\
            .order_by("finalizedAt", direction="DESCENDING")\
            .limit(limit)\
            .stream()
        
        history = []
        for doc in campaigns:
            data = doc.to_dict()
            history.append({
                "campaignId": data.get("campaignId"),
                "weekCycleId": data.get("weekCycleId"),
                "startDate": data.get("startDate"),
                "endDate": data.get("endDate"),
                "topThree": data.get("topThree", []),
                "totalParticipants": data.get("totalParticipants"),
                "finalizedAt": data.get("finalizedAt")
            })
        
        return history
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
