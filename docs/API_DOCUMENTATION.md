## MasjidConnect Backend API Documentation

### Base URL
Development: `http://localhost:8000`  
Production: `https://masjidconnect-api.onrender.com`

### Authentication
Most endpoints require Firebase authentication. User UID is extracted from Firebase ID token in the `Authorization: Bearer {token}` header.

---

## Masjid Management

### Check if Masjid Exists
Check if a masjid is already registered in the system.

```
POST /api/masjid/check-exists
Content-Type: application/json

{
  "name": "Al-Noor Mosque",
  "city": "New York",
  "country": "United States"
}

Response (200):
{
  "exists": false,
  "masjid": null
}

Response (200) - Already exists:
{
  "exists": true,
  "masjid": {
    "masjidId": "MSJ-1234-NYC",
    "name": "Al-Noor Mosque",
    "city": "New York",
    "country": "United States",
    "memberCount": 45
  }
}
```

**Error Responses:**
- 400: Missing required fields
- 500: Database error

---

### Register New Masjid
Register a new masjid and generate QR code.

```
POST /api/masjid/register
Content-Type: application/json
Authorization: Bearer {firebase_token}

{
  "name": "Al-Noor Mosque",
  "country": "United States",
  "city": "New York",
  "area": "Manhattan",
  "latitude": 40.7128,
  "longitude": -74.0060,
  "registeredBy": "user_uid_123"
}

Response (201):
{
  "success": true,
  "masjidId": "MSJ-1234-NYC",
  "name": "Al-Noor Mosque",
  "qrCodeUrl": "https://storage.googleapis.com/bucket/qr/MSJ-1234-NYC.png",
  "qrCodeData": "{\"masjidId\": \"MSJ-1234-NYC\", \"name\": \"Al-Noor Mosque\", \"city\": \"New York\", \"version\": \"v1\"}"
}
```

**Error Responses:**
- 400: Masjid already exists / Invalid data
- 401: Unauthorized
- 500: QR generation failed

---

### Search Masjids
Search for masjids by name and sort by distance.

```
GET /api/masjid/search?q=Al%20Noor&lat=40.7128&lng=-74.0060

Response (200):
{
  "results": [
    {
      "masjidId": "MSJ-1234-NYC",
      "name": "Al-Noor Mosque",
      "city": "New York",
      "country": "United States",
      "distance_km": 0.0,
      "memberCount": 45,
      "coordinates": {
        "lat": 40.7128,
        "lng": -74.0060
      }
    },
    {
      "masjidId": "MSJ-5678-BRK",
      "name": "Al-Noor Mosque Brooklyn",
      "city": "Brooklyn",
      "country": "United States",
      "distance_km": 8.5,
      "memberCount": 32,
      "coordinates": {
        "lat": 40.6501,
        "lng": -73.9496
      }
    }
  ]
}
```

**Query Parameters:**
- `q` (required): Search query (minimum 2 characters)
- `lat` (required): User latitude
- `lng` (required): User longitude
- `limit` (optional): Max results (default: 10)

**Error Responses:**
- 400: Missing coordinates or query
- 500: Database error

---

## Authentication

### Complete User Profile
Create user profile after Google sign-in.

```
POST /api/auth/complete-profile
Content-Type: application/json
Authorization: Bearer {firebase_token}

{
  "uid": "user_uid_123",
  "fullName": "Ahmed Hassan",
  "masjidId": "MSJ-1234-NYC",
  "fcmToken": "exponent[...xyz]"
}

Response (200):
{
  "success": true,
  "uid": "user_uid_123",
  "fullName": "Ahmed Hassan",
  "masjidId": "MSJ-1234-NYC",
  "masjidName": "Al-Noor Mosque",
  "createdAt": "2025-01-17T10:30:00Z"
}
```

**Error Responses:**
- 400: Invalid masjid or missing fields
- 401: Unauthorized
- 409: User already exists
- 500: Database error

---

### Verify User
Check if user profile exists.

```
GET /api/auth/verify/user_uid_123
Authorization: Bearer {firebase_token}

Response (200) - User exists:
{
  "exists": true,
  "uid": "user_uid_123",
  "fullName": "Ahmed Hassan",
  "masjidId": "MSJ-1234-NYC",
  "masjidName": "Al-Noor Mosque",
  "lifetimePrayerCount": 127,
  "badges": ["first_scan", "fajr_champion"]
}

Response (200) - User doesn't exist:
{
  "exists": false,
  "uid": "user_uid_123"
}
```

**Error Responses:**
- 401: Unauthorized
- 500: Database error

---

## Prayer Times

### Get Prayer Times
Retrieve today's prayer times for a masjid.

```
GET /api/prayer-times/MSJ-1234-NYC?date=2025-01-17

Response (200):
{
  "date": "2025-01-17",
  "masjidId": "MSJ-1234-NYC",
  "fajr": "04:30",
  "dhuhr": "12:15",
  "asr": "15:45",
  "maghrib": "18:20",
  "isha": "19:45",
  "cached": false,
  "fetchedAt": "2025-01-17T10:00:00Z"
}
```

**Query Parameters:**
- `date` (optional): Date in YYYY-MM-DD format (default: today)
- `method` (optional): Calculation method code (default: 2 for ISNA)

**Cache Behavior:**
- First request: Fetches from Aladhan API, caches in Firestore
- Subsequent requests: Returns cached data if ≤ 24 hours old
- If cache miss or > 24 hours: Refetches from API

**Error Responses:**
- 404: Masjid not found
- 500: Aladhan API error / Database error

---

## Salah Scanning

### Mark Salah (QR Scan)
Mark salah after scanning masjid QR code. **This is the core endpoint.**

```
POST /api/salah/scan
Content-Type: application/json
Authorization: Bearer {firebase_token}

{
  "userId": "user_uid_123",
  "masjidId": "MSJ-1234-NYC",
  "qrData": "{\"masjidId\": \"MSJ-1234-NYC\", \"name\": \"Al-Noor Mosque\", \"city\": \"New York\", \"version\": \"v1\"}",
  "scanTime": "2025-01-17T04:35:00Z"
}

Response (200) - Success:
{
  "success": true,
  "salatName": "Fajr",
  "lifetimeCount": 128,
  "weekCount": 5,
  "currentRank": 2,
  "campaignId": "MSJ-1234-NYC_2025-W03",
  "newBadges": ["fajr_champion"],
  "message": "Subhanallah! You prayed Fajr. You're now #2 this week!"
}

Response (400) - Not in prayer time window:
{
  "success": false,
  "error": "NOT_IN_SALAH_WINDOW",
  "message": "You're not within the Dhuhr prayer window (±30 min)",
  "nextPrayer": {"name": "Dhuhr", "time": "12:15"}
}

Response (400) - Duplicate scan:
{
  "success": false,
  "error": "DUPLICATE_SCAN",
  "message": "You've already marked Dhuhr today"
}
```

**Validation Pipeline (Backend Only):**
1. Parse scan timestamp
2. Verify user exists and matches masjidId
3. Fetch prayer times (with caching)
4. Detect active salah (first matching ±30 min window)
5. Check for duplicate scan (same user+salah+day)
6. Create salahLog document
7. Increment user lifetimePrayerCount
8. Update weeklyCampaign rankings (atomic transaction)
9. Re-sort rankings by count, assign rank numbers
10. Check and award badges
11. Return results

**Error Responses:**
- 400: Invalid QR data / Not in salah window / Duplicate scan
- 401: Unauthorized / User not found
- 404: Masjid not found
- 500: Database error

---

## Rankings & Campaigns

### Get Current Week Rankings
Get the current active campaign leaderboard for a masjid.

```
GET /api/rankings/MSJ-1234-NYC
Authorization: Bearer {firebase_token}

Response (200):
{
  "success": true,
  "campaignId": "MSJ-1234-NYC_2025-W03",
  "masjidId": "MSJ-1234-NYC",
  "weekCycleId": "2025-W03",
  "startDate": "2025-01-17T00:00:00Z",
  "endDate": "2025-01-23T23:59:59Z",
  "isActive": true,
  "totalParticipants": 45,
  "rankings": [
    {
      "rank": 1,
      "userId": "user_xyz",
      "fullName": "Muhammad Ali",
      "count": 7,
      "isCurrent": false
    },
    {
      "rank": 2,
      "userId": "user_123",
      "fullName": "Ahmed Hassan",
      "count": 5,
      "isCurrent": true
    }
  ],
  "topThree": [
    {"userId": "user_xyz", "fullName": "Muhammad Ali", "count": 7},
    {"userId": "user_456", "fullName": "Fatimah Khan", "count": 6},
    {"userId": "user_789", "fullName": "Hassan Ahmad", "count": 5}
  ]
}
```

**Error Responses:**
- 404: Masjid not found
- 500: Database error

---

### Get Ranking History
Get past 10 completed campaigns for a masjid.

```
GET /api/rankings/MSJ-1234-NYC/history?limit=10
Authorization: Bearer {firebase_token}

Response (200):
{
  "success": true,
  "campaigns": [
    {
      "campaignId": "MSJ-1234-NYC_2025-W02",
      "weekCycleId": "2025-W02",
      "startDate": "2025-01-10T00:00:00Z",
      "endDate": "2025-01-16T23:59:59Z",
      "topThree": [
        {"userId": "user_xyz", "fullName": "Muhammad Ali", "count": 7},
        {"userId": "user_456", "fullName": "Fatimah Khan", "count": 7},
        {"userId": "user_789", "fullName": "Hassan Ahmad", "count": 6}
      ],
      "totalParticipants": 43,
      "finalizedAt": "2025-01-17T00:05:00Z"
    }
  ]
}
```

**Query Parameters:**
- `limit` (optional): Max campaigns to return (default: 10, max: 100)

---

## Community Room

### Get Messages
Fetch messages from masjid community room with pagination.

```
GET /api/room/MSJ-1234-NYC/messages?limit=50&before=1705430400000
Authorization: Bearer {firebase_token}

Response (200):
{
  "success": true,
  "masjidId": "MSJ-1234-NYC",
  "messages": [
    {
      "messageId": "msg_001",
      "senderId": "user_123",
      "senderName": "Ahmed Hassan",
      "senderPhoto": "https://...",
      "type": "text",
      "content": "Assalamu alaikum everyone! 🕌",
      "timestamp": "2025-01-17T10:30:00Z",
      "isPinned": false
    },
    {
      "messageId": "msg_002",
      "senderId": "user_456",
      "senderName": "Fatimah Khan",
      "senderPhoto": "https://...",
      "type": "voice",
      "content": "https://storage.googleapis.com/bucket/voice/msg_002.mp3",
      "duration": 12,
      "timestamp": "2025-01-17T10:35:00Z",
      "isPinned": false
    }
  ],
  "hasMore": true,
  "oldestTimestamp": "2025-01-17T10:30:00Z"
}
```

**Query Parameters:**
- `limit` (optional): Max messages (default: 50)
- `before` (optional): Pagination cursor (unix timestamp in ms)

**Message Types:**
- `text`: String in `content` field
- `voice`: Firebase Storage URL in `content`, duration in seconds

---

### Send Text Message
Send a text message to masjid room.

```
POST /api/room/MSJ-1234-NYC/message/text
Content-Type: application/json
Authorization: Bearer {firebase_token}

{
  "senderId": "user_123",
  "content": "Assalamu alaikum everyone! 🕌"
}

Response (201):
{
  "success": true,
  "messageId": "msg_001",
  "timestamp": "2025-01-17T10:30:00Z"
}
```

**Validation:**
- Content length: 1-1000 characters
- Sender must be member of masjid
- Rate limiting: Max 5 messages per minute per user

**Error Responses:**
- 400: Empty content / Content too long
- 401: Unauthorized
- 403: User not member of masjid
- 429: Rate limit exceeded
- 500: Database error

---

### Send Voice Message
Send a voice message (audio file) to masjid room.

```
POST /api/room/MSJ-1234-NYC/message/voice
Content-Type: application/json
Authorization: Bearer {firebase_token}

{
  "senderId": "user_123",
  "storageUrl": "https://storage.googleapis.com/bucket/voice/msg_audio.mp3",
  "duration": 12
}

Response (201):
{
  "success": true,
  "messageId": "msg_002",
  "timestamp": "2025-01-17T10:35:00Z",
  "duration": 12
}
```

**Validation:**
- Duration: 1-60 seconds
- Storage URL must be Firebase Storage
- Sender must be member of masjid
- File must be audio (mp3, m4a, wav)

**Error Responses:**
- 400: Invalid duration / Invalid storage URL
- 401: Unauthorized
- 403: User not member of masjid
- 404: Audio file not found
- 500: Database error

---

## Health Check

### API Health Status
Check if API is running and all services are healthy.

```
GET /health

Response (200):
{
  "status": "healthy",
  "timestamp": "2025-01-17T10:30:00Z",
  "version": "1.0.0"
}
```

---

## Error Handling

All error responses follow this format:

```json
{
  "success": false,
  "error": "ERROR_CODE",
  "message": "Human-readable error message",
  "timestamp": "2025-01-17T10:30:00Z"
}
```

**Common Error Codes:**
- `INVALID_INPUT`: Validation failed
- `UNAUTHORIZED`: Missing or invalid auth token
- `FORBIDDEN`: User doesn't have permission
- `NOT_FOUND`: Resource doesn't exist
- `CONFLICT`: Resource already exists
- `RATE_LIMITED`: Too many requests
- `INTERNAL_ERROR`: Server error

---

## Rate Limiting

- **Default**: 100 requests per minute per IP
- **Messages**: 5 requests per minute per user
- **QR Scans**: 1 request per 30 seconds per user (prevent spam)

Header response includes:
- `X-RateLimit-Limit`: Max requests
- `X-RateLimit-Remaining`: Requests left
- `X-RateLimit-Reset`: Unix timestamp when limit resets

---

## Pagination

List endpoints use cursor-based pagination with `limit` and `before` parameters.

**Example:**
```
GET /api/room/{masjidId}/messages?limit=50&before=1705430400000

Response includes:
- messages: [...]
- hasMore: true
- oldestTimestamp: 1705430400000

// Next page:
GET /api/room/{masjidId}/messages?limit=50&before=1705430400000
```

---

## Real-time Features

The mobile app uses Firestore real-time listeners for:
- **Rankings**: Subscribed to weeklyCampaigns/{campaignId} for live updates
- **Messages**: Subscribed to masjidRooms/{masjidId} for new messages
- **User stats**: Subscribed to users/{userId} for stat changes

Real-time listeners are automatically unsubscribed when component unmounts.

---

## Testing the API

### Using cURL

```bash
# Check Masjid Exists
curl -X POST http://localhost:8000/api/masjid/check-exists \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Al-Noor Mosque",
    "city": "New York",
    "country": "United States"
  }'

# Register Masjid
curl -X POST http://localhost:8000/api/masjid/register \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "name": "Al-Noor Mosque",
    "country": "United States",
    "city": "New York",
    "area": "Manhattan",
    "latitude": 40.7128,
    "longitude": -74.0060,
    "registeredBy": "user_uid_123"
  }'

# Get Prayer Times
curl http://localhost:8000/api/prayer-times/MSJ-1234-NYC

# Mark Salah
curl -X POST http://localhost:8000/api/salah/scan \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "userId": "user_uid_123",
    "masjidId": "MSJ-1234-NYC",
    "qrData": "...",
    "scanTime": "2025-01-17T04:35:00Z"
  }'
```

### Using Postman

Import the following collection URL:
```
https://github.com/masjidconnect/api-docs/postman_collection.json
```

---

## API Versioning

Current version: `v1`  
All endpoints use `/api/` prefix without explicit version.

Future versions will use `/api/v2/`, `/api/v3/`, etc.

---

**Last Updated**: June 2025  
**API Version**: 1.0.0  
**Swagger Documentation**: http://localhost:8000/docs (when running locally)
