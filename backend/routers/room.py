"""
Masjid community room messaging endpoints.
"""
from fastapi import APIRouter, HTTPException, UploadFile, File
from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List

from firebase_config import db


router = APIRouter(prefix="/api/room", tags=["room"])


class TextMessageRequest(BaseModel):
    senderId: str
    content: str


class VoiceMessageRequest(BaseModel):
    senderId: str
    storageUrl: str
    duration: int  # seconds


@router.get("/{masjid_id}/messages")
async def get_room_messages(
    masjid_id: str,
    limit: int = 50,
    before: Optional[str] = None
):
    """
    Get paginated messages for a masjid room.
    """
    try:
        query = db.collection("masjidRooms")\
            .where("masjidId", "==", masjid_id)\
            .order_by("timestamp", direction="DESCENDING")\
            .limit(limit)
        
        if before:
            # Pagination: get messages before a certain timestamp
            before_time = datetime.fromisoformat(before.replace('Z', '+00:00'))
            query = query.where("timestamp", "<", before_time)
        
        docs = query.stream()
        messages = []
        
        for doc in docs:
            data = doc.to_dict()
            messages.append({
                "messageId": doc.id,
                "senderId": data.get("senderId"),
                "senderName": data.get("senderName"),
                "senderPhoto": data.get("senderPhoto"),
                "type": data.get("type"),
                "content": data.get("content"),
                "duration": data.get("duration"),
                "isPinned": data.get("isPinned"),
                "timestamp": data.get("timestamp")
            })
        
        # Reverse to get chronological order
        messages.reverse()
        
        return messages
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{masjid_id}/message/text")
async def send_text_message(masjid_id: str, request: TextMessageRequest):
    """
    Send a text message to masjid room.
    """
    try:
        # Verify user belongs to masjid
        user_doc = db.collection("users").document(request.senderId).get()
        
        if not user_doc.exists:
            raise HTTPException(status_code=404, detail="User not found")
        
        user_data = user_doc.to_dict()
        
        if user_data.get("masjidId") != masjid_id:
            raise HTTPException(status_code=403, detail="Not a member of this masjid")
        
        # Create message document
        message_doc = {
            "masjidId": masjid_id,
            "senderId": request.senderId,
            "senderName": user_data.get("fullName"),
            "senderPhoto": user_data.get("photoUrl", ""),
            "type": "text",
            "content": request.content,
            "duration": None,
            "isPinned": False,
            "timestamp": datetime.utcnow()
        }
        
        # Save to Firestore
        message_ref = db.collection("masjidRooms").add(message_doc)
        
        # Send FCM notification to other members in this masjid
        # (Simplified - in production, send to all members)
        
        return {
            "success": True,
            "messageId": message_ref[1].id,
            "timestamp": message_doc["timestamp"]
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{masjid_id}/message/voice")
async def send_voice_message(masjid_id: str, request: VoiceMessageRequest):
    """
    Send a voice note to masjid room.
    """
    try:
        if request.duration > 60:
            raise HTTPException(status_code=400, detail="Voice note cannot exceed 60 seconds")
        
        # Verify user belongs to masjid
        user_doc = db.collection("users").document(request.senderId).get()
        
        if not user_doc.exists:
            raise HTTPException(status_code=404, detail="User not found")
        
        user_data = user_doc.to_dict()
        
        if user_data.get("masjidId") != masjid_id:
            raise HTTPException(status_code=403, detail="Not a member of this masjid")
        
        # Create message document with voice note URL
        message_doc = {
            "masjidId": masjid_id,
            "senderId": request.senderId,
            "senderName": user_data.get("fullName"),
            "senderPhoto": user_data.get("photoUrl", ""),
            "type": "voice",
            "content": request.storageUrl,
            "duration": request.duration,
            "isPinned": False,
            "timestamp": datetime.utcnow()
        }
        
        # Save to Firestore
        message_ref = db.collection("masjidRooms").add(message_doc)
        
        return {
            "success": True,
            "messageId": message_ref[1].id,
            "timestamp": message_doc["timestamp"]
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{masjid_id}/user/stats")
async def get_user_stats(user_id: str):
    """
    Get comprehensive user statistics.
    """
    try:
        user_doc = db.collection("users").document(user_id).get()
        
        if not user_doc.exists:
            raise HTTPException(status_code=404, detail="User not found")
        
        user_data = user_doc.to_dict()
        masjid_id = user_data.get("masjidId")
        
        # Get prayer logs for calendar data
        salah_logs = db.collection("salahLogs")\
            .where("userId", "==", user_id)\
            .where("masjidId", "==", masjid_id)\
            .stream()
        
        logs_by_day = {}
        for log_doc in salah_logs:
            log_data = log_doc.to_dict()
            day_key = log_data.get("dayKey")
            if day_key not in logs_by_day:
                logs_by_day[day_key] = 0
            logs_by_day[day_key] += 1
        
        return {
            "uid": user_id,
            "fullName": user_data.get("fullName"),
            "masjidName": user_data.get("masjidName"),
            "lifetimePrayerCount": user_data.get("lifetimePrayerCount"),
            "bestWeekCount": user_data.get("bestWeekCount"),
            "currentStreak": user_data.get("currentStreak"),
            "perfectWeeks": user_data.get("perfectWeeks"),
            "badges": user_data.get("badges", []),
            "joinedAt": user_data.get("joinedAt"),
            "calendarData": logs_by_day
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
