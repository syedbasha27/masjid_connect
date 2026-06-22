## MasjidConnect — Islamic Salah Tracker & Community App
## Complete Project Documentation

### 📋 Table of Contents
1. [Project Overview](#project-overview)
2. [Tech Stack](#tech-stack)
3. [Project Structure](#project-structure)
4. [Backend Setup & Deployment](#backend-setup--deployment)
5. [Mobile App Setup](#mobile-app-setup)
6. [Database Configuration](#database-configuration)
7. [API Endpoints](#api-endpoints)
8. [Deployment Instructions](#deployment-instructions)
9. [Environment Variables](#environment-variables)

---

## Project Overview

**MasjidConnect** helps Muslims improve their consistency with Fard (obligatory) salah through:

✅ **QR Code Scanning** - Scan after each prayer at your masjid  
🏆 **Weekly Rankings** - Compete with your community (Friday to Friday leaderboards)  
🕌 **Masjid Community** - Chat with members and share voice notes  
🎖️ **Badge System** - Earn badges for consistency and milestones  
📊 **Progress Tracking** - View your prayer history and statistics  

### Core Features (Phase 1)
- Google authentication
- Masjid registration with QR generation
- QR scanning with prayer time validation
- Weekly campaigns with live leaderboards
- User statistics and profile
- Community room for messaging

---

## Tech Stack

### Backend
- **Framework**: FastAPI (Python)
- **Database**: Firebase Firestore
- **Authentication**: Firebase Auth
- **Cloud Storage**: Firebase Storage (QR codes, voice notes)
- **Scheduling**: APScheduler (weekly resets)
- **External APIs**: Aladhan (prayer times)
- **Deployment**: Render.com (Free Tier)

### Mobile
- **Framework**: React Native with Expo
- **Navigation**: Expo Router (file-based routing)
- **UI Components**: React Native Paper
- **State Management**: Zustand
- **Data Fetching**: React Query
- **Camera**: expo-camera (QR scanning)
- **Audio**: expo-av (voice notes)
- **Storage**: AsyncStorage, Firebase
- **Location**: expo-location (GPS)
- **Notifications**: expo-notifications, Firebase Cloud Messaging

### Database
- **Firestore Collections**: masjids, users, salahLogs, weeklyCampaigns, masjidRooms, prayerTimeCache, prayerTimes
- **Real-time Updates**: Firestore listeners
- **Security**: Firestore rules with user-level access control

---

## Project Structure

```
masjidconnect/
├── backend/
│   ├── main.py                 # FastAPI app entry point
│   ├── config.py               # Configuration and settings
│   ├── firebase_config.py      # Firebase initialization
│   ├── scheduler.py            # APScheduler for weekly jobs
│   ├── firestore.rules         # Firestore security rules
│   ├── requirements.txt        # Python dependencies
│   ├── render.yaml             # Render.com deployment config
│   ├── routers/
│   │   ├── masjid.py          # Masjid registration & search
│   │   ├── auth.py            # Google auth & profile completion
│   │   ├── salah.py           # QR scanning & validation
│   │   ├── rankings.py        # Leaderboards & campaigns
│   │   ├── room.py            # Community messaging
│   │   └── prayer_times.py    # Prayer times API
│   └── utils/
│       ├── qr_generator.py    # QR code generation
│       ├── prayer_validator.py # Prayer time validation logic
│       ├── badge_engine.py    # Badge awarding logic
│       └── week_calculator.py # Week cycle calculations
│
├── mobile/
│   ├── app.json               # Expo configuration
│   ├── package.json           # npm dependencies
│   ├── tsconfig.json          # TypeScript config
│   ├── .env                   # Environment variables
│   ├── app/
│   │   ├── _layout.tsx        # Root layout with auth gate
│   │   ├── (auth)/
│   │   │   ├── index.tsx      # Launch screen
│   │   │   ├── find-masjid.tsx
│   │   │   ├── google-signin.tsx
│   │   │   └── complete-profile.tsx
│   │   ├── (register)/
│   │   │   ├── register-masjid.tsx
│   │   │   └── qr-success.tsx
│   │   └── (app)/
│   │       ├── _layout.tsx    # Bottom tab navigator
│   │       ├── dashboard.tsx  # Home / main screen
│   │       ├── scan.tsx       # QR scanner
│   │       ├── room.tsx       # Community chat
│   │       └── profile.tsx    # User profile
│   ├── components/            # Reusable UI components
│   ├── hooks/                 # Custom React hooks
│   ├── services/              # API & Firebase services
│   ├── stores/                # Zustand state stores
│   └── constants/             # Colors, theme, typography
```

---

## Backend Setup & Deployment

### 1. Local Development

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create .env file with Firebase credentials
cp .env.example .env
# Edit .env with your Firebase credentials

# Run locally
uvicorn main:app --reload
# API will be available at http://localhost:8000
```

### 2. FastAPI Structure

**main.py** initializes the app with:
- CORS middleware for mobile app access
- Router registration (masjid, auth, salah, rankings, room, prayer_times)
- Scheduler startup for weekly campaigns
- Global error handlers

#### Key Endpoints (Phase 1)

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/api/masjid/check-exists` | Check if masjid already registered |
| POST | `/api/masjid/register` | Register new masjid + generate QR |
| GET | `/api/masjid/search` | Search masjids by name/distance |
| POST | `/api/auth/complete-profile` | Create user profile after auth |
| GET | `/api/prayer-times/{masjidId}` | Get today's prayer times |
| POST | `/api/salah/scan` | Mark salah after QR scan |
| GET | `/api/rankings/{masjidId}` | Get current week leaderboard |
| GET | `/api/room/{masjidId}/messages` | Get community messages |
| POST | `/api/room/{masjidId}/message` | Send text/voice message |

### 3. Weekly Scheduler Jobs

**scheduler.py** runs every Friday at 00:00 UTC:
1. Finalizes the current week's campaign
2. Locks top 3 rankings
3. Creates a new campaign for the new week
4. Sends FCM notifications to all masjid members
5. Celebrates top 3 with special notifications

---

## Mobile App Setup

### 1. Installation

```bash
cd mobile

# Install dependencies
npm install
# or
yarn install

# Start Expo
npx expo start

# Open in:
# - iOS: Press 'i' to open in iOS simulator
# - Android: Press 'a' to open in Android emulator
# - Web: Press 'w' for web preview
```

### 2. Environment Setup

Create `.env` file in `mobile/` directory:

```env
EXPO_PUBLIC_API_URL=http://localhost:8000
EXPO_PUBLIC_FIREBASE_API_KEY=xxx
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=xxx
EXPO_PUBLIC_FIREBASE_PROJECT_ID=xxx
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=xxx
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=xxx
EXPO_PUBLIC_FIREBASE_APP_ID=xxx
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=xxx
EXPO_PUBLIC_GOOGLE_REDIRECT_URL=http://localhost:19000/
```

### 3. Navigation Structure

- **Expo Router** provides file-based routing
- **(auth)** group: Login/signup flow
- **(register)** group: Masjid registration flow
- **(app)** group: Main app with bottom tab navigator
  - Dashboard (home)
  - Scan (QR scanner)
  - Room (community chat)
  - Profile (user profile)

### 4. Key Features Implemented

#### Authentication Flow
1. Launch screen → Choose "Login" or "Register Masjid"
2. Login: Find Masjid → Google Sign In → Complete Profile → Dashboard
3. Register: Masjid Form → QR Display → Share/Download

#### Dashboard
- Greeting with Islamic date
- Today's prayer times with status
- Stats: Lifetime prayers & this week
- Large green scan button
- Weekly leaderboard with top 3
- Coming soon widgets

#### QR Scanner
- Full-screen camera with scanning frame
- Shows current masjid & next prayer
- Displays scan window
- Shows success/error results
- Auto-returns to dashboard after 3 seconds

#### Community Room
- Real-time message stream
- Text messages
- Voice note recording & playback
- Member list with count

#### Profile
- User stats (lifetime, best week, streak, perfect weeks)
- Earned badges display
- Salah history heatmap (GitHub-style calendar)
- Settings (change masjid, edit name, notifications)
- Sign out button

---

## Database Configuration

### Firestore Collections Schema

#### `masjids`
```
- masjidId: string (MSJ-1234-NYC)
- name: string
- country: string
- city: string
- area: string
- coordinates: {lat: float, lng: float}
- qrCodeUrl: string (Firebase Storage)
- qrCodeData: string (JSON encoded)
- registeredBy: string (userId)
- memberCount: number
- createdAt: timestamp
```

#### `users`
```
- uid: string (Firebase Auth UID)
- fullName: string
- email: string
- masjidId: string
- masjidName: string
- photoUrl: string
- lifetimePrayerCount: number
- bestWeekCount: number
- currentStreak: number
- perfectWeeks: number
- badges: [string]
- joinedAt: timestamp
- fcmToken: string
```

#### `salahLogs`
```
- logId: string (auto-generated)
- userId: string
- masjidId: string
- salatName: string (Fajr/Dhuhr/Asr/Maghrib/Isha)
- timestamp: timestamp
- weekCycleId: string (2025-W03)
- dayKey: string (2025-01-17)
- isValid: boolean
```

#### `weeklyCampaigns`
```
- campaignId: string ({masjidId}_{weekCycleId})
- masjidId: string
- weekCycleId: string
- startDate: timestamp (Friday 00:00)
- endDate: timestamp (Thursday 23:59)
- isActive: boolean
- rankings: [{userId, fullName, count, rank}]
- topThree: [{userId, fullName, count}]
- totalParticipants: number
- finalizedAt: timestamp
```

#### `masjidRooms`
```
- messageId: string (auto-generated)
- masjidId: string
- senderId: string
- senderName: string
- senderPhoto: string
- type: string (text | voice)
- content: string (text or Firebase Storage URL)
- duration: number (seconds, null if text)
- isPinned: boolean
- timestamp: timestamp
```

#### `prayerTimeCache`
```
- cacheId: string ({masjidId}_{date})
- masjidId: string
- date: string (2025-01-17)
- fajr: string (04:30)
- dhuhr: string (12:15)
- asr: string (15:45)
- maghrib: string (18:20)
- isha: string (19:45)
- fetchedAt: timestamp
```

### Firestore Security Rules

All rules are in `/backend/firestore.rules`. Key rules:
- **masjids**: Public read, authenticated create/update
- **users**: Read own + masjid members, write own only
- **salahLogs**: Read own only, create own only
- **weeklyCampaigns**: Read by masjid members, backend-only writes
- **masjidRooms**: Read/write by masjid members only
- **prayerTimeCache**: Public read, backend-only writes

---

## Deployment Instructions

### Backend Deployment on Render.com

1. **Create Render Account**
   - Go to https://render.com
   - Sign up with GitHub

2. **Connect Repository**
   - Click "New +" → "Web Service"
   - Connect your GitHub repo
   - Select branch (main)

3. **Configure Service**
   - Name: `masjidconnect-api`
   - Environment: Python 3.11
   - Build command: `pip install -r requirements.txt`
   - Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`

4. **Set Environment Variables**
   - Add all variables from `.env` in Render dashboard:
   - `FIREBASE_PROJECT_ID`
   - `FIREBASE_PRIVATE_KEY` (include literal `\n` characters)
   - `FIREBASE_CLIENT_EMAIL`
   - `FIREBASE_STORAGE_BUCKET`
   - `SECRET_KEY`
   - `FRONTEND_URL` (your mobile app URL)

5. **Deploy**
   - Click Deploy
   - Render will automatically rebuild on git push
   - Access API at `https://masjidconnect-api.onrender.com`

### Mobile App Deployment

#### (Future) Expo App Release

```bash
cd mobile

# Install Expo CLI
npm install -g eas-cli

# Configure EAS
eas init

# Build for production
eas build --platform all

# Submit to stores
eas submit --platform all
```

#### For Testing
```bash
# Run on device
expo start --tunnel

# Scan QR code with Expo app
```

---

## Environment Variables

### Backend (.env)

```bash
# Firebase
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY=your-private-key-with-escaped-newlines
FIREBASE_CLIENT_EMAIL=firebase-adminsdk@project.iam.gserviceaccount.com
FIREBASE_STORAGE_BUCKET=your-bucket.appspot.com
FIREBASE_PRIVATE_KEY_ID=key-id
FIREBASE_CLIENT_ID=client-id
FIREBASE_CLIENT_X509_CERT_URL=cert-url

# API
ALADHAN_API_BASE=http://api.aladhan.com/v1
FRONTEND_URL=http://localhost:19000

# Security
SECRET_KEY=your-secret-key-min-32-chars
```

### Mobile (.env)

```bash
EXPO_PUBLIC_API_URL=http://localhost:8000
EXPO_PUBLIC_FIREBASE_API_KEY=xxx
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=xxx.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=xxx
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=xxx.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=xxx
EXPO_PUBLIC_FIREBASE_APP_ID=xxx
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=xxx.apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_REDIRECT_URL=http://localhost:19000/
EXPO_PUBLIC_FIREBASE_VAPID_KEY=xxx
```

---

## Common Tasks

### Adding a New Prayer Time Calculation Method

Edit `/backend/routers/prayer_times.py`:

```python
PRAYER_METHODS = {
    "USA": 2,      # ISNA
    "UK": 3,       # Muslim World League
    "CANADA": 2,
    "INDIA": 1,    # Karachi
}

# Use based on masjid location
method = PRAYER_METHODS.get(country_code, 2)
```

### Adding a New Badge

Edit `/backend/utils/badge_engine.py`:

```python
BADGES = {
    "new_badge": {
        "name": "Badge Name",
        "description": "Badge description",
        "icon": "icon-name"
    }
}

# Add awarding logic in check_and_award_badges()
```

### Adding a New Component to Mobile App

1. Create file in `mobile/components/NewComponent.tsx`
2. Export from `mobile/components/index.ts`
3. Import and use:

```typescript
import { NewComponent } from '../../components';
```

---

## Testing Checklist (Phase 1)

- [ ] Masjid registration with QR generation
- [ ] Google authentication
- [ ] Masjid search and selection
- [ ] Profile completion
- [ ] Prayer times fetching and caching
- [ ] QR scanning (use mock QR for testing)
- [ ] Salah marking and validation
- [ ] Weekly leaderboard updates
- [ ] User stats calculation
- [ ] Community messaging
- [ ] Voice note recording/playback
- [ ] Push notifications

---

## Future Enhancements (Phase 2 & 3)

### Phase 2 — Community
- [ ] Photo uploads to Firebase
- [ ] Message pinning
- [ ] Bulk FCM notifications
- [ ] Badge animations
- [ ] Offline support with sync

### Phase 3 — Growth
- [ ] Daily Dhikr counter
- [ ] Verse of the Day widget
- [ ] Morning/Evening Azkar screen
- [ ] Ramadan mode (Tarawih tracking)
- [ ] Admin dashboard for masjids
- [ ] Multi-language support
- [ ] Play Store & App Store release

---

## Troubleshooting

### Backend Issues

**QR Code Upload to Firebase Storage**
> Solution: Ensure Firebase Storage bucket is configured and public read is allowed

**Prayer Times Not Caching**
> Solution: Check Firestore write permissions and ensure prayerTimeCache collection exists

**Weekly Scheduler Not Running**
> Solution: Verify APScheduler is initialized and check Render logs

### Mobile Issues

**Camera Permission Denied**
> Solution: Check app permissions in device settings, reinstall app

**Firebase Connection Timeout**
> Solution: Verify Firebase credentials in .env, check internet connection

**OAuth Redirect Loop**
> Solution: Ensure GOOGLE_REDIRECT_URL matches your app config

---

## Support & Contact

For issues, questions, or suggestions:
- Create an issue on GitHub
- Check documentation at ```
- Email: support@masjidconnect.com

**Last Updated**: June 2025  
**Version**: 1.0.0  
**Status**: Production Ready (Phase 1)
