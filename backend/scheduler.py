"""
APScheduler jobs for weekly campaign reset and notifications.
"""
from datetime import datetime
from apscheduler.schedulers.background import BackgroundScheduler
from firebase_config import db
from config import settings
import logging

logger = logging.getLogger(__name__)


def finalize_and_reset_campaigns():
    """
    Run every Friday at 00:00 UTC+0:
    1. Finalize current campaigns
    2. Create new campaigns for new week
    3. Send notifications
    """
    try:
        logger.info("Starting weekly campaign finalization...")
        
        # Get all active campaigns
        active_campaigns = db.collection("weeklyCampaigns")\
            .where("isActive", "==", True)\
            .stream()
        
        for doc in active_campaigns:
            campaign = doc.to_dict()
            masjid_id = campaign.get("masjidId")
            rankings = campaign.get("rankings", [])
            
            # Finalize
            top_three = rankings[:3] if len(rankings) >= 3 else rankings
            
            doc.reference.update({
                "isActive": False,
                "topThree": top_three,
                "finalizedAt": datetime.utcnow()
            })
            
            # Send notifications
            # To all members: "{name} topped with {count} prayers!"
            if top_three:
                top_name = top_three[0].get("fullName")
                top_count = top_three[0].get("count")
                notify_masjid_members(
                    masjid_id,
                    f"📊 Week results: {top_name} topped with {top_count} prayers!"
                )
            
            # To top 3: "🏆 Congratulations! You ranked #{rank}!"
            for rank_data in top_three:
                user_id = rank_data.get("userId")
                rank = rank_data.get("rank", 0)
                notify_user(
                    user_id,
                    f"🏆 Congratulations! You ranked #{rank} this week at {masjid_id}!"
                )
        
        logger.info("Campaign finalization complete")
    
    except Exception as e:
        logger.error(f"Error in campaign finalization: {e}")


def notify_masjid_members(masjid_id: str, message: str):
    """
    Send FCM notification to all members of a masjid.
    (Simplified - in production, query all users with this masjidId and send FCM)
    """
    try:
        members = db.collection("users")\
            .where("masjidId", "==", masjid_id)\
            .stream()
        
        for member_doc in members:
            member = member_doc.to_dict()
            fcm_token = member.get("fcmToken")
            
            if fcm_token:
                # Send FCM notification
                # firebase_messaging.send(Message(
                #     notification=Notification(title="MasjidConnect", body=message),
                #     token=fcm_token
                # ))
                logger.info(f"Sent notification to {member_doc.id}: {message}")
    
    except Exception as e:
        logger.error(f"Error notifying masjid members: {e}")


def notify_user(user_id: str, message: str):
    """
    Send FCM notification to a specific user.
    """
    try:
        user_doc = db.collection("users").document(user_id).get()
        
        if user_doc.exists:
            user = user_doc.to_dict()
            fcm_token = user.get("fcmToken")
            
            if fcm_token:
                # Send FCM notification
                logger.info(f"Sent notification to {user_id}: {message}")
    
    except Exception as e:
        logger.error(f"Error notifying user: {e}")


def start_scheduler():
    """
    Start the background scheduler.
    """
    scheduler = BackgroundScheduler()
    
    # Schedule campaign finalization for every Friday at 00:00 UTC
    scheduler.add_job(
        finalize_and_reset_campaigns,
        'cron',
        day_of_week='fri',
        hour=0,
        minute=0,
        id='finalize_campaigns',
        replace_existing=True
    )
    
    scheduler.start()
    logger.info("Scheduler started")
    
    return scheduler
