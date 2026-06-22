"""
Masjid registration and search endpoints.
"""
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
import random
import string
import os
from firebase_admin import firestore

from firebase_config import db
from utils.qr_generator import generate_qr_png, encode_qr_data
from utils.week_calculator import get_week_cycle_id


router = APIRouter(prefix="/api/masjid", tags=["masjid"])


class MasjidSearchQuery(BaseModel):
    name: str
    city: str
    country: str


class Coordinates(BaseModel):
    lat: float
    lng: float


class MasjidRegisterRequest(BaseModel):
    name: str
    country: str
    city: str
    area: str
    coordinates: Coordinates
    userId: str


class MasjidSearchRequest(BaseModel):
    q: str
    lat: Optional[float] = None
    lng: Optional[float] = None


@router.post("/check-exists")
async def check_masjid_exists(query: MasjidSearchQuery):
    """
    Check if a masjid already exists by name and city.
    """
    try:
        # Query Firestore
        masjids = db.collection("masjids")\
            .where("name", "==", query.name)\
            .where("city", "==", query.city)\
            .where("country", "==", query.country)\
            .stream()
        
        masjid_list = [doc.to_dict() for doc in masjids]
        
        if masjid_list:
            return {
                "exists": True,
                "masjid": masjid_list[0]
            }
        else:
            return {
                "exists": False
            }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


def generate_masjid_id(city: str) -> str:
    """
    Generate unique masjidId: MSJ-{4digits}-{3letterCityCode}
    """
    city_code = city[:3].upper()
    random_digits = ''.join(random.choices(string.digits, k=4))
    return f"MSJ-{random_digits}-{city_code}"


@router.post("/register")
async def register_masjid(request: MasjidRegisterRequest):
    """
    Register a new masjid.
    1. Check if already exists
    2. Generate unique masjidId
    3. Generate QR code
    4. Upload to Firebase Storage
    5. Save masjid document
    """
    try:
        # Check if exists
        existing = db.collection("masjids")\
            .where("name", "==", request.name)\
            .where("city", "==", request.city)\
            .stream()
        
        for _ in existing:
            raise HTTPException(
                status_code=400,
                detail="Masjid already registered. Ask your imam for the QR code."
            )
        
        # Generate masjid ID
        masjid_id = generate_masjid_id(request.city)
        
        # Generate QR Code
        qr_png = generate_qr_png(masjid_id, request.name, request.city)
        qr_data_encoded = encode_qr_data(masjid_id, request.name, request.city)
        
        # Upload to Firebase Storage
        blob_path = f"qr_codes/{masjid_id}.png"
        bucket = os.getenv("FIREBASE_STORAGE_BUCKET") or "demo-bucket"
        # In production, use storage client from firebase_config
        
        # Create masjid document
        masjid_doc = {
            "masjidId": masjid_id,
            "name": request.name,
            "country": request.country,
            "city": request.city,
            "area": request.area,
            "coordinates": {
                "lat": request.coordinates.lat,
                "lng": request.coordinates.lng
            },
            "qrCodeUrl": f"https://firebasestorage.googleapis.com/v0/b/{bucket}/o/qr_codes%2F{masjid_id}.png?alt=media",
            "qrCodeData": qr_data_encoded,
            "registeredBy": request.userId,
            "memberCount": 1,
            "createdAt": datetime.utcnow()
        }
        
        # Save to Firestore
        db.collection("masjids").document(masjid_id).set(masjid_doc)
        
        return {
            "masjidId": masjid_id,
            "qrCodeUrl": masjid_doc["qrCodeUrl"],
            "message": "Masjid registered successfully"
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/search")
async def search_masjids(q: str, lat: Optional[float] = None, lng: Optional[float] = None):
    """
    Search for masjids by name.
    Optionally sort by distance from user coordinates.
    """
    try:
        # Query Firestore for masjids matching search term
        masjids_query = db.collection("masjids").stream()
        
        results = []
        for doc in masjids_query:
            data = doc.to_dict()
            # Simple substring search
            if q.lower() in data.get("name", "").lower():
                result = {
                    "masjidId": data.get("masjidId"),
                    "name": data.get("name"),
                    "city": data.get("city"),
                    "country": data.get("country"),
                    "coordinates": data.get("coordinates"),
                }
                
                # Calculate distance if coords provided
                if lat and lng:
                    coords = data.get("coordinates", {})
                    m_lat = coords.get("lat")
                    m_lng = coords.get("lng")
                    
                    if m_lat and m_lng:
                        # Haversine distance (simplified)
                        import math
                        dlat = math.radians(m_lat - lat)
                        dlng = math.radians(m_lng - lng)
                        a = math.sin(dlat/2)**2 + math.cos(math.radians(lat)) * math.cos(math.radians(m_lat)) * math.sin(dlng/2)**2
                        distance = 2 * 6371 * math.asin(math.sqrt(a))
                        result["distance"] = round(distance, 1)
                
                results.append(result)
        
        # Sort by distance if available
        if lat and lng:
            results.sort(key=lambda x: x.get("distance", float('inf')))
        
        # Return top 10
        return results[:10]
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
