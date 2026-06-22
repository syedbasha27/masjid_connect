"""
Badge earning logic for users.
"""
from datetime import datetime, timezone, timedelta
from typing import List, Dict
from .week_calculator import get_week_cycle_id, get_friday_to_friday_range


BADGES = {
    "first_scan": {
        "name": "First Prayer",
        "description": "Your first salah scan",
        "icon": "star"
    },
    "fajr_champion": {
        "name": "Fajr Champion",
        "description": "All 7 Fajr prayers in one week",
        "icon": "sunrise"
    },
    "warrior_7day": {
        "name": "Salah Warrior",
        "description": "35/35 prayers in one week (complete week)",
        "icon": "fire"
    },
    "consistent_30": {
        "name": "Consistent",
        "description": "25+ prayers for 4 consecutive weeks",
        "icon": "trending-up"
    },
    "early_bird": {
        "name": "Early Bird",
        "description": "Fajr scanned 5+ times in one week",
        "icon": "weather-sunrise"
    },
    "top_3_weekly": {
        "name": "Top 3",
        "description": "Finished in top 3 of weekly campaign",
        "icon": "medal"
    }
}


def check_and_award_badges(
    user_id: str,
    db_client,
    new_salah_name: str = None,
    user_lifetime_count: int = None
) -> List[str]:
    """
    Check if user has earned new badges.
    Returns list of newly earned badge IDs.
    """
    newly_earned = []
    
    # Get user document
    user_ref = db_client.collection("users").document(user_id)
    user_doc = user_ref.get()
    
    if not user_doc.exists:
        return newly_earned
    
    user_data = user_doc.to_dict()
    existing_badges = user_data.get("badges", [])
    
    # Badge 1: First Scan
    if "first_scan" not in existing_badges and user_lifetime_count and user_lifetime_count >= 1:
        newly_earned.append("first_scan")
    
    # Get current week stats
    current_week = get_week_cycle_id()
    masjid_id = user_data.get("masjidId")
    
    if masjid_id:
        # Get this week's campaign
        campaign_id = f"{masjid_id}_{current_week}"
        campaign_ref = db_client.collection("weeklyCampaigns").document(campaign_id)
        campaign_doc = campaign_ref.get()
        
        if campaign_doc.exists:
            campaign_data = campaign_doc.to_dict()
            rankings = campaign_data.get("rankings", [])
            
            # Find user's rank
            user_rank = next((r for r in rankings if r["userId"] == user_id), None)
            
            # Badge 6: Top 3 Weekly
            if user_rank and user_rank.get("rank", 999) <= 3:
                if "top_3_weekly" not in existing_badges:
                    newly_earned.append("top_3_weekly")
            
            # Badge 2: Fajr Champion (all 7 Fajr in a week)
            if new_salah_name == "Fajr":
                fajr_count = sum(1 for r in rankings if r["userId"] == user_id 
                               and r.get("fajr_count", 0))
                # This would need detailed tracking, simplified here
        
        # Get user's salah logs for this week
        friday_start, thursday_end = get_friday_to_friday_range()
        # Convert naive datetime bounds to UTC aware datetimes
        friday_start = friday_start.replace(tzinfo=timezone.utc)
        thursday_end = thursday_end.replace(tzinfo=timezone.utc)
        
        salah_logs_query = db_client.collection("salahLogs")\
            .where("userId", "==", user_id)\
            .where("masjidId", "==", masjid_id)\
            .where("timestamp", ">=", friday_start)\
            .where("timestamp", "<=", thursday_end)
        
        salah_logs = salah_logs_query.stream()
        logs_list = [doc.to_dict() for doc in salah_logs]
        
        # Badge 3: Warrior 7day (35/35 prayers in a week)
        if len(logs_list) >= 35:
            if "warrior_7day" not in existing_badges:
                newly_earned.append("warrior_7day")
        
        # Badge 5: Early Bird (5+ Fajr in a week)
        fajr_count = sum(1 for log in logs_list if log.get("salatName") == "Fajr")
        if fajr_count >= 5:
            if "early_bird" not in existing_badges:
                newly_earned.append("early_bird")
    
    # Badge 4: Consistent (25+ prayers for 4 consecutive weeks)
    # This requires checking last 4 weeks
    if True:  # Placeholder for complex logic
        pass
    
    # Update user badges
    if newly_earned:
        all_badges = list(set(existing_badges + newly_earned))
        user_ref.update({"badges": all_badges})
    
    return newly_earned
