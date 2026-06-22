## MasjidConnect Backend Architecture & Utilities Reference

### Table of Contents
1. [Backend Architecture](#backend-architecture)
2. [Utilities Reference](#utilities-reference)
3. [Database Patterns](#database-patterns)
4. [Error Handling](#error-handling)
5. [Performance Optimization](#performance-optimization)

---

## Backend Architecture

### Project Structure

```
backend/
├── main.py                    # FastAPI app initialization
├── config.py                  # Configuration & settings
├── firebase_config.py         # Firebase initialization
├── scheduler.py               # APScheduler for weekly jobs
├── firestore.rules            # Firestore security rules
├── requirements.txt           # Python dependencies
├── render.yaml                # Render.com deployment
├── routers/                   # API endpoint handlers
│   ├── __init__.py
│   ├── masjid.py             # Masjid registration & search
│   ├── auth.py               # Authentication endpoints
│   ├── prayer_times.py       # Prayer times API
│   ├── salah.py              # QR scanning & validation
│   ├── rankings.py           # Leaderboards
│   └── room.py               # Community messaging
└── utils/                     # Business logic utilities
    ├── __init__.py
    ├── qr_generator.py       # QR code generation
    ├── prayer_validator.py   # Prayer time validation
    ├── badge_engine.py       # Badge awarding logic
    └── week_calculator.py    # Campaign week calculations
```

### Core Components

#### main.py — App Entry Point

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import masjid, auth, salah, rankings, room, prayer_times
from scheduler import init_scheduler, shutdown_scheduler

app = FastAPI(title="MasjidConnect API", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:19000", "exp://localhost:19000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(masjid.router, prefix="/api/masjid", tags=["Masjid"])
app.include_router(auth.router, prefix="/api/auth", tags=["Auth"])
app.include_router(salah.router, prefix="/api/salah", tags=["Salah"])
app.include_router(rankings.router, prefix="/api/rankings", tags=["Rankings"])
app.include_router(room.router, prefix="/api/room", tags=["Room"])
app.include_router(prayer_times.router, prefix="/api/prayer-times", tags=["Prayer Times"])

@app.get("/health")
async def health_check():
    return {"status": "healthy", "version": "1.0.0"}

@app.on_event("startup")
async def startup_event():
    init_scheduler()

@app.on_event("shutdown")
async def shutdown_event():
    shutdown_scheduler()
```

#### config.py — Configuration Management

```python
from pydantic import BaseSettings
import os
from functools import lru_cache

class Settings(BaseSettings):
    # Firebase Admin SDK
    firebase_project_id: str
    firebase_private_key: str
    firebase_client_email: str
    firebase_storage_bucket: str
    firebase_private_key_id: str
    firebase_client_id: str
    firebase_client_x509_cert_url: str
    
    # API Configuration
    aladhan_api_base: str = "http://api.aladhan.com/v1"
    frontend_url: str = "http://localhost:19000"
    
    # Security
    secret_key: str  # Must be 32+ chars
    
    class Config:
        env_file = ".env"
        case_sensitive = False

@lru_cache()
def get_settings():
    return Settings()

settings = get_settings()
```

**Usage:**
```python
from config import settings
project_id = settings.firebase_project_id
```

#### firebase_config.py — Firebase Initialization

```python
from firebase_admin import initialize_app, credentials, firestore, storage, auth
from config import settings
import json

def init_firebase():
    """Initialize Firebase Admin SDK"""
    
    # Build service account dict from env vars
    service_account = {
        "type": "service_account",
        "project_id": settings.firebase_project_id,
        "private_key_id": settings.firebase_private_key_id,
        "private_key": settings.firebase_private_key,
        "client_email": settings.firebase_client_email,
        "client_id": settings.firebase_client_id,
        "auth_uri": "https://accounts.google.com/o/oauth2/auth",
        "token_uri": "https://oauth2.googleapis.com/token",
        "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
        "client_x509_cert_url": settings.firebase_client_x509_cert_url,
    }
    
    # Initialize Firebase
    cred = credentials.Certificate(service_account)
    initialize_app(cred, {
        'storageBucket': settings.firebase_storage_bucket
    })

# Initialize
init_firebase()

# Export instances for use in other modules
db = firestore.client()
storage_client = storage.bucket()
auth_client = auth
```

**Usage:**
```python
from firebase_config import db, storage_client, auth_client

# Write to Firestore
db.collection('users').document(uid).set({...})

# Read from Firestore
user_doc = db.collection('users').document(uid).get()

# Upload to Storage
blob = storage_client.blob(f"qr/{masjid_id}.png")
blob.upload_from_string(image_data)
```

#### scheduler.py — Weekly Jobs

```python
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
from firebase_config import db
from utils.week_calculator import get_week_cycle_id
import logging

logger = logging.getLogger(__name__)
scheduler = BackgroundScheduler()

def finalize_and_reset_campaigns():
    """
    Runs every Friday at 00:00 UTC
    1. Ends current campaign (isActive = false)
    2. Locks top 3 rankings
    3. Creates new campaign for next week
    4. Sends notifications to all members
    """
    logger.info("Starting weekly campaign finalization...")
    
    # Get all masjids
    masjids = db.collection('masjids').stream()
    
    for masjid_doc in masjids:
        masjid_data = masjid_doc.to_dict()
        masjid_id = masjid_doc.id
        
        # Get active campaign
        campaigns = db.collection('weeklyCampaigns')\
            .where('masjidId', '==', masjid_id)\
            .where('isActive', '==', True)\
            .stream()
        
        for campaign_doc in campaigns:
            campaign_data = campaign_doc.to_dict()
            campaign_id = campaign_doc.id
            
            # Finalize campaign
            db.collection('weeklyCampaigns')\
                .document(campaign_id)\
                .update({
                    'isActive': False,
                    'finalizedAt': firestore.firestore.SERVER_TIMESTAMP,
                })
            
            # Extract top 3
            rankings = sorted(
                campaign_data.get('rankings', []),
                key=lambda x: x['count'],
                reverse=True
            )[:3]
            
            # Update top 3
            db.collection('weeklyCampaigns')\
                .document(campaign_id)\
                .update({'topThree': rankings})
            
            # Send FCM notifications to all members
            # (implementation depends on Firebase Cloud Messaging setup)
            logger.info(f"Finalized campaign {campaign_id}")
    
    logger.info("Weekly campaign finalization complete")

def init_scheduler():
    """Initialize and start scheduler"""
    # Run finalization every Friday at 00:00 UTC
    scheduler.add_job(
        finalize_and_reset_campaigns,
        trigger=CronTrigger(day_of_week='fri', hour=0, minute=0),
        id='weekly_finalization',
        name='Weekly campaign finalization',
        replace_existing=True
    )
    scheduler.start()
    logger.info("Scheduler initialized")

def shutdown_scheduler():
    """Shutdown scheduler"""
    if scheduler.running:
        scheduler.shutdown()
        logger.info("Scheduler shutdown")
```

---

## Utilities Reference

### week_calculator.py — Campaign Week Utilities

Handles Friday-to-Friday week calculations.

#### get_week_cycle_id(date=None)

Returns ISO week identifier in format `YYYY-WXX`.

```python
from utils.week_calculator import get_week_cycle_id
from datetime import datetime

# Current week
week_id = get_week_cycle_id()
# Returns: "2025-W03"

# Specific date
monday = datetime(2025, 1, 20)
week_id = get_week_cycle_id(monday)
# Returns: "2025-W04"
```

**Logic:**
- Uses Python's `datetime.isocalendar().week`
- Returns week number from ISO 8601 standard

**Note on Friday-to-Friday:**
> ISO weeks start on Monday. The implementation uses `weekCycleId` as a campaign identifier, while actual day-of-week checks (is it Friday?) are done elsewhere.

#### get_friday_to_friday_range(date=None)

Returns start and end datetime for the campaign week.

```python
from utils.week_calculator import get_friday_to_friday_range
from datetime import datetime

friday_start, thursday_end = get_friday_to_friday_range()
# Returns: (datetime(2025, 1, 17, 0, 0), datetime(2025, 1, 23, 23, 59))

# For specific date
date = datetime(2025, 1, 20)
friday_start, thursday_end = get_friday_to_friday_range(date)
# Same week: Friday Jan 17 00:00 to Thursday Jan 23 23:59
```

**Logic:**
1. Find current/date's ISO week
2. Calculate Monday of that week
3. Subtract 3 days to get Friday of previous week (campaign start)
4. Add 4 days to get Thursday of current week (campaign end)

---

### qr_generator.py — QR Code Generation

Generates and encodes QR codes for masjids.

#### generate_qr_png(masjid_id, name, city)

Generates QR code PNG image.

```python
from utils.qr_generator import generate_qr_png
from io import BytesIO

# Generate QR
image_bytes = generate_qr_png(
    masjid_id="MSJ-1234-NYC",
    name="Al-Noor Mosque",
    city="New York"
)

# Returns BytesIO object containing PNG image

# Upload to Firebase Storage
from firebase_config import storage_client
blob = storage_client.blob(f"qr/MSJ-1234-NYC.png")
blob.upload_from_string(image_bytes.getvalue(), content_type='image/png')
```

**QR Code Specifications:**
- Format: PNG image
- Size: 200x200 pixels
- Error correction: Level M (15%)
- Box size: 5 pixels
- Border: 2 boxes (8 pixels)

#### encode_qr_data(masjid_id, name, city)

Encodes QR data as JSON string.

```python
from utils.qr_generator import encode_qr_data

qr_json = encode_qr_data(
    masjid_id="MSJ-1234-NYC",
    name="Al-Noor Mosque",
    city="New York"
)

# Returns:
# '{"masjidId": "MSJ-1234-NYC", "name": "Al-Noor Mosque", "city": "New York", "version": "v1"}'
```

**Data Structure:**
```json
{
  "masjidId": "MSJ-1234-NYC",
  "name": "Al-Noor Mosque",
  "city": "New York",
  "version": "v1"
}
```

The `version` field allows for future format changes.

#### decode_qr_data(qr_json)

Decodes QR JSON string back to dict.

```python
from utils.qr_generator import decode_qr_data

qr_data = '{"masjidId": "MSJ-1234-NYC", "name": "Al-Noor Mosque", "city": "New York", "version": "v1"}'
decoded = decode_qr_data(qr_data)

# Returns:
# {
#   "masjidId": "MSJ-1234-NYC",
#   "name": "Al-Noor Mosque",
#   "city": "New York",
#   "version": "v1"
# }
```

---

### prayer_validator.py — Prayer Time Validation

Validates prayer times and windows.

#### detect_active_salah(current_time, prayer_times, window_minutes=30)

Detects which salah is currently active.

```python
from utils.prayer_validator import detect_active_salah
from datetime import datetime

prayer_times = {
    "fajr": "04:30",
    "dhuhr": "12:15",
    "asr": "15:45",
    "maghrib": "18:20",
    "isha": "19:45"
}

current_time = datetime(2025, 1, 17, 4, 35)  # 04:35

salah_name = detect_active_salah(current_time, prayer_times)
# Returns: "Fajr"

# No active salah
current_time = datetime(2025, 1, 17, 8, 0)  # 08:00 (between Fajr and Dhuhr)
salah_name = detect_active_salah(current_time, prayer_times)
# Returns: None
```

**Window Logic:**
- Checks ±30 minutes (default) around each prayer time
- Returns first matching prayer in priority order: Fajr → Dhuhr → Asr → Maghrib → Isha
- If no match, returns None

#### is_within_window(current_time, prayer_time_str, window_minutes=30)

Checks if current time is within prayer window.

```python
from utils.prayer_validator import is_within_window
from datetime import datetime

prayer_time = "04:30"
current_time = datetime(2025, 1, 17, 4, 35)

within = is_within_window(current_time, prayer_time, window_minutes=30)
# Returns: True

# Edge case: just outside window
current_time = datetime(2025, 1, 17, 3, 59)  # 3:59 AM
within = is_within_window(current_time, prayer_time, window_minutes=30)
# Returns: False (before 4:00 AM window start)
```

#### get_next_prayer_time(current_time, prayer_times)

Returns the next upcoming prayer.

```python
from utils.prayer_validator import get_next_prayer_time
from datetime import datetime

prayer_times = {
    "fajr": "04:30",
    "dhuhr": "12:15",
    "asr": "15:45",
    "maghrib": "18:20",
    "isha": "19:45"
}

current_time = datetime(2025, 1, 17, 4, 0)  # 04:00 AM

salah_name, time_str = get_next_prayer_time(current_time, prayer_times)
# Returns: ("Fajr", "04:30")

# Current time after all prayers
current_time = datetime(2025, 1, 17, 20, 30)  # 20:30 (after Isha)

salah_name, time_str = get_next_prayer_time(current_time, prayer_times)
# Returns: ("Fajr", "04:30") - next day's Fajr
```

#### parse_time_string(time_str)

Converts HH:MM string to today's datetime.

```python
from utils.prayer_validator import parse_time_string
from datetime import datetime

time_dt = parse_time_string("04:30")
# Returns: datetime(2025, 1, 17, 4, 30) - today at 4:30 AM
```

---

### badge_engine.py — Badge Awarding Logic

Automatically awards badges based on user achievements.

#### check_and_award_badges(user_id, db_client, new_salah_name=None, user_lifetime_count=None)

Checks conditions and returns newly earned badges.

```python
from utils.badge_engine import check_and_award_badges
from firebase_config import db

# After user marks a salah
new_badges = check_and_award_badges(
    user_id="user_123",
    db_client=db,
    new_salah_name="Fajr",
    user_lifetime_count=1
)

# Returns: ["first_scan"] - list of newly earned badge IDs
```

**Badge Types:**

1. **first_scan** - User marks first salah
   - Trigger: `lifetime_count == 1`
   - Auto-awarded on first scan

2. **fajr_champion** - 7+ Fajr prayers in a single week
   - Trigger: `count >= 7 && salah_name == "Fajr"`
   - Checked after each Fajr scan

3. **warrior_7day** - 35 total prayers in a week (5 per day for 7 days)
   - Trigger: `week_count >= 35`
   - Perfection badge

4. **consistent_30day** - 4+ consecutive perfect weeks (25+ per week)
   - Trigger: Last 4 completed weeks all have count >= 25
   - Long-term consistency

5. **early_bird** - 5+ Fajr prayers completed (any time)
   - Trigger: `fajr_count >= 5`
   - Cumulative

6. **top_3_weekly** - Top 3 in final rankings (3 weeks)
   - Trigger: Awarded during finalize_campaigns
   - Auto-awarded on Friday

**Implementation:**

```python
def check_and_award_badges(user_id, db_client, ...):
    new_badges = []
    
    # Get user doc
    user_doc = db_client.collection('users').document(user_id).get()
    user_data = user_doc.to_dict()
    
    # Check each badge condition
    if user_data['lifetimePrayerCount'] == 1:
        new_badges.append('first_scan')
    
    if new_salah_name == 'Fajr' and get_fajr_count_this_week() >= 7:
        new_badges.append('fajr_champion')
    
    # ... more checks ...
    
    # Update user doc with new badges
    if new_badges:
        user_doc.reference.update({
            'badges': firestore.firestore.ArrayUnion(new_badges)
        })
    
    return new_badges
```

---

## Database Patterns

### Atomic Transactions

Used for ranking updates to prevent race conditions.

```python
from firebase_config import db

@db.transaction
def update_rankings_transaction(transaction, campaign_id, user_id):
    """
    Atomically:
    1. Get current campaign
    2. Increment user count
    3. Re-sort rankings
    4. Update document
    """
    campaign_ref = db.collection('weeklyCampaigns').document(campaign_id)
    campaign_data = transaction.get(campaign_ref).to_dict()
    
    # Update ranking
    rankings = campaign_data['rankings']
    user_rank = next((r for r in rankings if r['userId'] == user_id), None)
    if user_rank:
        user_rank['count'] += 1
    
    # Re-sort
    rankings.sort(key=lambda x: x['count'], reverse=True)
    for i, rank in enumerate(rankings):
        rank['rank'] = i + 1
    
    # Update
    transaction.update(campaign_ref, {'rankings': rankings})

# Usage
transaction = db.transaction()
update_rankings_transaction(transaction, campaign_id, user_id)
```

### Real-time Listeners

Used in mobile app for live updates.

```python
def on_snapshot(doc_snapshot, changes, read_time):
    for doc in doc_snapshot:
        print(f'Received document snapshot: {doc.id}')
        print(f'Data: {doc.to_dict()}')

# Subscribe to changes
listener = db.collection('weeklyCampaigns')\
    .document(campaign_id)\
    .on_snapshot(on_snapshot)

# Unsubscribe when done
listener.unsubscribe()
```

### Query Pagination

Used for messages and history endpoints.

```python
# First page
messages = db.collection('masjidRooms')\
    .where('masjidId', '==', masjid_id)\
    .order_by('timestamp', direction=firestore.Query.DESCENDING)\
    .limit(50)\
    .stream()

# Get oldest timestamp from last message
oldest_timestamp = messages[-1]['timestamp']

# Next page (before = pagination cursor)
next_messages = db.collection('masjidRooms')\
    .where('masjidId', '==', masjid_id)\
    .where('timestamp', '<', oldest_timestamp)\
    .order_by('timestamp', direction=firestore.Query.DESCENDING)\
    .limit(50)\
    .stream()
```

---

## Error Handling

### Custom Exception Classes

```python
from fastapi import HTTPException

class MasjidNotFoundError(HTTPException):
    def __init__(self, masjid_id: str):
        super().__init__(
            status_code=404,
            detail=f"Masjid {masjid_id} not found"
        )

class NotInSalahWindowError(HTTPException):
    def __init__(self, next_prayer: str, next_time: str):
        super().__init__(
            status_code=400,
            detail=f"Not in salah window. Next prayer: {next_prayer} at {next_time}"
        )

class DuplicateScanError(HTTPException):
    def __init__(self, salah_name: str):
        super().__init__(
            status_code=400,
            detail=f"You already marked {salah_name} today"
        )
```

### Error Response Format

```python
from fastapi import JSONResponse

@app.exception_handler(NotInSalahWindowError)
async def not_in_salah_handler(request, exc):
    return JSONResponse(
        status_code=400,
        content={
            "success": False,
            "error": "NOT_IN_SALAH_WINDOW",
            "message": str(exc.detail),
            "timestamp": datetime.utcnow().isoformat()
        }
    )
```

---

## Performance Optimization

### Caching Prayer Times

```python
def get_prayer_times(masjid_id: str, date: str):
    # Check cache first
    cache_doc = db.collection('prayerTimeCache')\
        .document(f"{masjid_id}_{date}")\
        .get()
    
    if cache_doc.exists:
        cache_data = cache_doc.to_dict()
        # Check if cache is fresh (< 24 hours)
        if is_cache_fresh(cache_data['fetchedAt']):
            return cache_data
    
    # Cache miss - fetch from Aladhan
    prayer_times = await fetch_prayer_times_from_aladhan(...)
    
    # Update cache
    db.collection('prayerTimeCache')\
        .document(f"{masjid_id}_{date}")\
        .set({
            **prayer_times,
            'fetchedAt': firestore.firestore.SERVER_TIMESTAMP
        })
    
    return prayer_times
```

### Batch Writes

```python
# Update top 3 users with badges
batch = db.batch()

for user in top_three:
    user_ref = db.collection('users').document(user['userId'])
    batch.update(user_ref, {
        'badges': firestore.firestore.ArrayUnion(['top_3_weekly'])
    })

batch.commit()
```

### Firestore Indexes

For faster queries, create indexes:
- `salahLogs`: (masjidId, userId, dayKey) - for duplicate detection
- `weeklyCampaigns`: (masjidId, isActive) - for current campaign
- `masjidRooms`: (masjidId, timestamp) - for message pagination

---

## Testing Backend

### Using FastAPI TestClient

```python
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def test_health_check():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"

def test_check_masjid_exists():
    response = client.post("/api/masjid/check-exists", json={
        "name": "Al-Noor",
        "city": "New York",
        "country": "United States"
    })
    assert response.status_code == 200
    assert "exists" in response.json()
```

### Using pytest

```bash
pip install pytest pytest-asyncio

# Run tests
pytest tests/

# With coverage
pytest --cov=. tests/
```

---

**Last Updated**: June 2025  
**Backend Version**: 1.0.0  
**Python**: 3.11+
