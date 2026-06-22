"""
Authentication endpoints.
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from datetime import datetime
from firebase_admin import auth
from firebase_config import db


router = APIRouter(prefix="/api/auth", tags=["auth"])


class CompleteProfileRequest(BaseModel):
    uid: str
    fullName: str
    masjidId: str
    fcmToken: str


@router.post("/complete-profile")
async def complete_profile(request: CompleteProfileRequest):
    """
    Complete user profile after Google Auth.
    1. Verify Firebase ID token (handled by middleware in production)
    2. Create user document in Firestore
    3. Increment masjid memberCount
    """
    try:
        # Create user document
        user_doc = {
            "uid": request.uid,
            "fullName": request.fullName,
            "email": "",  # Provided by Firebase Auth
            "masjidId": request.masjidId,
            "masjidName": "",  # Will be fetched from masjid doc
            "photoUrl": "",  # From Google Auth
            "lifetimePrayerCount": 0,
            "bestWeekCount": 0,
            "currentStreak": 0,
            "perfectWeeks": 0,
            "badges": [],
            "joinedAt": datetime.utcnow(),
            "fcmToken": request.fcmToken
        }
        
        # Get masjid name
        masjid_doc = db.collection("masjids").document(request.masjidId).get()
        if masjid_doc.exists:
            user_doc["masjidName"] = masjid_doc.to_dict().get("name", "")
            
            # Increment masjid member count
            masjid_doc_ref = db.collection("masjids").document(request.masjidId)
            masjid_doc_ref.update({
                "memberCount": firestore.Increment(1)
            })
        else:
            raise HTTPException(status_code=404, detail="Masjid not found")
        
        # Save user document
        db.collection("users").document(request.uid).set(user_doc)
        
        return {
            "success": True,
            "uid": request.uid,
            "fullName": request.fullName,
            "masjidName": user_doc["masjidName"]
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/verify/{uid}")
async def verify_user(uid: str):
    """
    Verify if user exists and get basic profile info.
    """
    try:
        user_doc = db.collection("users").document(uid).get()
        
        if not user_doc.exists:
            return {"exists": False}
        
        user_data = user_doc.to_dict()
        return {
            "exists": True,
            "uid": uid,
            "fullName": user_data.get("fullName"),
            "masjidId": user_data.get("masjidId"),
            "masjidName": user_data.get("masjidName")
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Import firestore for Increment
from firebase_admin import firestore
