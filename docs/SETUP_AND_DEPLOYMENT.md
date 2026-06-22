## MasjidConnect — Complete Setup & Deployment Guide

### Prerequisites

- **Node.js**: v16+ (download from nodejs.org)
- **Python**: v3.11+ (for backend development)
- **Git**: For version control
- **Firebase Account**: Free tier at console.firebase.google.com
- **Google Cloud Project**: For OAuth credentials
- **Render.com Account**: Free tier for deployment

---

## Phase 1: Firebase Setup

Complete this FIRST before running any code.

### Step 1: Create Firebase Project

1. Go to https://console.firebase.google.com
2. Click "Create a project"
3. Project name: `masjidconnect`
4. Select free tier (Spark plan)
5. Disable Google Analytics (or enable if you want)
6. Create project

### Step 2: Enable Required Services

1. In Firebase console, go to **Build** section
2. Enable **Firestore Database**
   - Start in test mode (we'll add security rules later)
   - Choose region (us-central1 recommended)
3. Enable **Authentication**
   - Go to Authentication → Sign-in method
   - Click Google
   - Click "Web SDK configuration"
   - Save for later
4. Enable **Storage**
   - Create new bucket (default settings)
5. Enable **Cloud Messaging**
   - Go to Cloud Messaging tab
   - Note down Server API Key

### Step 3: Get Firebase Configuration

1. In Firebase console, go to **Project Settings** (⚙️)
2. Scroll down to "Your apps"
3. Click "Web" icon to create web app
4. App name: `masjidconnect-web`
5. Copy the Firebase config object (looks like):

```javascript
const config = {
  apiKey: "xxx",
  authDomain: "xxx.firebaseapp.com",
  projectId: "xxx",
  storageBucket: "xxx.appspot.com",
  messagingSenderId: "xxx",
  appId: "xxx"
};
```

**Save this config** — you'll need it for `.env` files.

### Step 4: Create Service Account (For Backend)

1. Go to **Project Settings** → **Service Accounts** tab
2. Click **Generate New Private Key**
3. A `.json` file downloads with structure:

```json
{
  "type": "service_account",
  "project_id": "xxx",
  "private_key_id": "xxx",
  "private_key": "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n",
  "client_email": "firebase-adminsdk-xxx@xxx.iam.gserviceaccount.com",
  "client_id": "xxx",
  "auth_uri": "https://accounts.google.com/o/oauth2/auth",
  "token_uri": "https://oauth2.googleapis.com/token",
  "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
  "client_x509_cert_url": "xxx"
}
```

**Save this** — you'll use values from this for backend `.env`.

### Step 5: Configure Firestore Security Rules

1. In Firebase console, go to **Firestore Database**
2. Click **Rules** tab
3. Delete all existing rules
4. Copy and paste content from `/backend/firestore.rules`
5. Click **Publish**

These rules:
- Allow read/write to own user document
- Allow read/write to masjid messages for members
- Restrict salah logs to own user only
- Allow backend-only writes to rankings and campaigns

### Step 6: Create Firestore Collections (Manual Initialize)

Open Firestore Database and create empty collections:
- `masjids`
- `users`
- `salahLogs`
- `weeklyCampaigns`
- `masjidRooms`
- `prayerTimeCache`

(Don't worry about initial documents, these will be created dynamically)

---

## Phase 2: Google OAuth Setup

### Step 1: Create OAuth Credentials

1. Go to https://console.cloud.google.com
2. Select your Firebase project
3. Go to **APIs & Services** → **Credentials**
4. Click **+ Create Credentials** → **OAuth 2.0 Client ID**
5. Choose **Web application**
6. Name: `MasjidConnect Web`
7. Under **Authorized JavaScript origins**, add:
   - `http://localhost` (local dev)
   - `http://localhost:19000` (Expo)
   - Your Render.com URL later
8. Under **Authorized redirect URIs**, add:
   - `http://localhost:3000/callback` (web)
   - Your Render.com callback URL later
9. Click **Create**
10. Copy **Client ID** (you'll need this for mobile)

### Step 2: Android OAuth (Optional, for APK testing)

1. In Firebase console, go to **Settings** → **Your apps** → Android
2. Follow steps to register Android app
3. Download `google-services.json`
4. Take note of OAuth client ID (different from web)

### Step 3: iOS OAuth (Optional, for TestFlight)

1. In Firebase console, go to **Settings** → **Your apps** → iOS
2. Follow steps to register iOS app
3. Download `GoogleService-Info.plist`
4. Take note of OAuth client ID

---

## Phase 3: Backend Setup

### Step 1: Clone/Download Code

```bash
# Clone your repo or extract files to desktop
cd MasjidConnect/backend
```

### Step 2: Create Python Virtual Environment

```bash
# Windows
python -m venv venv
venv\Scripts\activate

# macOS/Linux
python3 -m venv venv
source venv/bin/activate
```

### Step 3: Install Dependencies

```bash
pip install -r requirements.txt
```

This installs:
- fastapi, uvicorn (web framework)
- firebase-admin (Firebase SDK)
- qrcode, Pillow (QR generation)
- httpx (async HTTP for Aladhan API)
- APScheduler (weekly jobs)
- pydantic (validation)

### Step 4: Create Backend .env File

Create `/backend/.env`:

```env
# Firebase Admin SDK
FIREBASE_PROJECT_ID=your_firebase_project_id_here
FIREBASE_PRIVATE_KEY=your_private_key_from_service_account_json
FIREBASE_CLIENT_EMAIL=your_client_email_from_service_account_json
FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
FIREBASE_PRIVATE_KEY_ID=your_private_key_id
FIREBASE_CLIENT_ID=your_client_id
FIREBASE_CLIENT_X509_CERT_URL=your_cert_url

# API
ALADHAN_API_BASE=http://api.aladhan.com/v1
FRONTEND_URL=http://localhost:19000

# Security
SECRET_KEY=your_secret_key_min_32_chars_make_it_random
```

**To get these values:**

From the service account JSON file you downloaded:
- `FIREBASE_PROJECT_ID` = `project_id`
- `FIREBASE_PRIVATE_KEY` = `private_key` (include literal `\n` in the middle, or use raw string)
- `FIREBASE_CLIENT_EMAIL` = `client_email`
- `FIREBASE_STORAGE_BUCKET` = `{project_id}.appspot.com`
- `FIREBASE_PRIVATE_KEY_ID` = `private_key_id`
- `FIREBASE_CLIENT_ID` = `client_id`
- `FIREBASE_CLIENT_X509_CERT_URL` = `client_x509_cert_url`

**For SECRET_KEY**, generate a random 32+ character string:

```bash
# On Windows/macOS/Linux:
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

### Step 5: Run Backend Locally

```bash
cd backend
uvicorn main:app --reload
```

You should see:
```
Uvicorn running on http://127.0.0.1:8000
```

### Step 6: Test Backend Health

```bash
curl http://localhost:8000/health
```

Response:
```json
{"status": "healthy", "timestamp": "...", "version": "1.0.0"}
```

### Step 7: View API Documentation

Open http://localhost:8000/docs in browser to see Swagger UI with all endpoints.

---

## Phase 4: Mobile App Setup

### Step 1: Install Node Modules

```bash
cd mobile
npm install
# or
yarn install
```

### Step 2: Create Mobile .env File

Create `/mobile/.env`:

```env
# Firebase (from web config you saved in Phase 1)
EXPO_PUBLIC_FIREBASE_API_KEY=your_api_key_from_web_config
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
EXPO_PUBLIC_FIREBASE_APP_ID=your_app_id

# Google OAuth (from Phase 2)
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=your_web_client_id.apps.googleusercontent.com

# Backend API
EXPO_PUBLIC_API_URL=http://localhost:8000

# Expo (for local development)
EXPO_PUBLIC_GOOGLE_REDIRECT_URL=http://localhost:19000/

# Firebase Cloud Messaging (optional, for push notifications)
EXPO_PUBLIC_FIREBASE_VAPID_KEY=your_server_api_key_from_firebase
```

### Step 3: Start Expo Development Server

```bash
cd mobile
npx expo start
```

You should see:
```
Metro Bundler ready at ws://localhost:19001
Expo Go at exp://localhost:19000
```

### Step 4: Open in Simulator

Press the appropriate key:
- **iOS**: Press `i` (requires macOS + Xcode)
- **Android**: Press `a` (requires Android emulator or ADB)
- **Web**: Press `w` (opens in browser, limited functionality)
- **Tunnel**: Press `t` (for physical device over internet)

Or scan QR code with **Expo Go** app (available on App Store / Google Play).

### Step 5: Test Auth Flow

1. Launch app → "Login / Sign Up" button
2. Select a masjid (test with "Al-Noor Mosque" if you created it)
3. Sign in with your Google account
4. Complete profile with your name
5. Should arrive at dashboard

### Step 6: Test QR Scan

⚠️ **Note:** You need a real QR code to test. Here's how:

1. Register a test masjid in your app:
   - On launch screen, click "Register Masjid"
   - Fill form (use current location)
   - Click "Register"
   - Download or screenshot the QR code
2. Print or display the QR code
3. Go to Scan screen in app
4. Scan the QR code
5. You should see success message

---

## Phase 5: Deploy Backend to Render.com

### Step 1: Create Render Account

1. Go to https://render.com
2. Sign up (use GitHub is easiest)
3. Authorize GitHub access

### Step 2: Connect GitHub Repository

1. In Render dashboard, click **New +**
2. Select **Web Service**
3. Select your GitHub repo (or connect new one)
4. Choose branch: `main`

### Step 3: Configure Service

1. Name: `masjidconnect-api`
2. Environment: `Python 3.11` (not Node)
3. Build command: `pip install -r requirements.txt`
4. Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
5. Plan: `Free` tier

### Step 4: Set Environment Variables

1. Click **Environment** tab
2. Add all variables from `/backend/.env`:
   - `FIREBASE_PROJECT_ID`
   - `FIREBASE_PRIVATE_KEY` (⚠️ include literal `\n` middle, or use raw string option)
   - `FIREBASE_CLIENT_EMAIL`
   - `FIREBASE_STORAGE_BUCKET`
   - `SECRET_KEY`
   - `ALADHAN_API_BASE` (http://api.aladhan.com/v1)
   - `FRONTEND_URL` (your production Expo URL)

3. Click **Save**

### Step 5: Deploy

1. Click **Create Web Service** (at bottom)
2. Render starts building (watch the logs)
3. Once deployed, you'll get a URL like: `https://masjidconnect-api-xxx.onrender.com`

### Step 6: Test Production API

```bash
curl https://masjidconnect-api-xxx.onrender.com/health
```

### Step 7: Update Mobile .env (Production)

```env
EXPO_PUBLIC_API_URL=https://masjidconnect-api-xxx.onrender.com
```

---

## Phase 6: Deploy Mobile App (EAS Build & Submission)

### Step 1: Install EAS CLI

```bash
npm install -g eas-cli
```

### Step 2: Configure EAS Project

```bash
cd mobile
eas init
# Follow prompts, select your Firebase project
```

This creates `eas.json` with build configuration.

### Step 3: Build for Android (APK for testing)

```bash
eas build --platform android --local
# or without --local to use EAS servers
```

This builds a signed APK. You can test on Android emulator or device.

### Step 4: Build for iOS (requires Apple Developer account)

```bash
eas build --platform ios --local
```

This builds an IPA. Requires paid Apple developer account for TestFlight.

### Step 5: Submit to Stores

```bash
# Android Play Store
eas submit --platform android

# iOS App Store
eas submit --platform ios
```

Follow prompts to authenticate with Google Play / App Store.

---

## Phase 7: Firebase Hosting (Optional Web Dashboard)

For future admin dashboard or web version:

```bash
npm install -g firebase-tools
firebase login
firebase init hosting
firebase deploy
```

---

## Testing Checklist

### Backend Tests

- [ ] API health check: `curl http://localhost:8000/health`
- [ ] Create masjid: POST to `/api/masjid/register`
- [ ] Search masjid: GET `/api/masjid/search?q=al&lat=0&lng=0`
- [ ] Get prayer times: GET `/api/prayer-times/{masjidId}`
- [ ] Mark salah: POST `/api/salah/scan` with QR data
- [ ] Get rankings: GET `/api/rankings/{masjidId}`
- [ ] Get room messages: GET `/api/room/{masjidId}/messages`
- [ ] Send message: POST `/api/room/{masjidId}/message/text`

### Mobile Tests

- [ ] Launch flow: App opens with launch screen
- [ ] Login flow: Find masjid → Google signin → complete profile → dashboard
- [ ] Dashboard: Prayer cards show, leaderboard displays
- [ ] QR scan: Opens camera, can scan QR, shows result
- [ ] Community room: Can see messages, send text, record voice
- [ ] Profile: Shows stats, badges, calendar heatmap
- [ ] Offline: Can view cached data (with offline support enabled)
- [ ] Push notifications: Receive prayer reminders (optional)

### End-to-End Flow

1. **User 1 registers masjid and signs up**
   - Creates new masjid
   - Gets QR code
   - Downloads/prints QR code

2. **User 2 signs in and joins User 1's masjid**
   - Searches and finds User 1's masjid
   - Signs in
   - Completes profile

3. **Both users scan QR code and mark salah**
   - User 1 scans QR → salah marked
   - Leaderboard updates (User 1: 1 prayer)
   - User 2 scans QR → salah marked
   - Leaderboard updates (both at 1, live update)

4. **Users message in community room**
   - User 1 sends text message
   - User 2 receives in real-time
   - User 2 records voice message
   - User 1 plays voice note

5. **Weekly campaign finalizes**
   - Friday 00:00 UTC → campaign ends
   - Leaderboard locks
   - Top 3 get badges (if new)
   - New week campaign starts

---

## Troubleshooting

### Backend Won't Start

**Error:** `firebase_admin` import fails
**Solution:** 
```bash
pip install firebase-admin
```

**Error:** Port 8000 already in use
**Solution:**
```bash
# Use different port
uvicorn main:app --port 8001
```

**Error:** Firestore credentials invalid
**Solution:**
- Verify `.env` has correct `FIREBASE_PRIVATE_KEY` from service account
- Private key must include literal `\n` characters (not escaped)
- Ensure project ID matches

### Mobile Won't Connect to Backend

**Error:** "Cannot connect to API"
**Solution:**
1. Check EXPO_PUBLIC_API_URL in `.env`
2. If local: ensure backend is running on `localhost:8000`
3. If Render: use full HTTPS URL
4. Check CORS settings in `/backend/main.py`

**Error:** Firebase credentials missing
**Solution:**
- All `EXPO_PUBLIC_FIREBASE_*` vars must be set
- Check `.env` file exists in `/mobile/` directory
- Restart Expo (`Ctrl+C` then `npx expo start`)

**Error:** Camera permission denied
**Solution:**
1. Check app permissions in device settings
2. Uninstall and reinstall app
3. Clear app cache if on real device

**Error:** QR scan not working
**Solution:**
- Ensure QR code is valid and not expired
- Test with generated QR code from masjid registration
- Check camera is in focus
- Try different lighting

### Firebase Errors

**Error:** "Insufficient Firestore quota"
**Solution:**
- You're on free tier (1K ops/day limit)
- Wait 24 hours or upgrade to Blaze pay-as-you-go

**Error:** "Request blocked by security rules"
**Solution:**
- Check Firestore rules in `/backend/firestore.rules`
- Ensure user is in correct masjid
- Verify `masjidId` match in user document

### Render Deployment Fails

**Error:** "Build command failed"
**Solution:**
- Check logs in Render dashboard
- Ensure Python 3.11 selected
- Verify all dependencies in `requirements.txt`

**Error:** "Service goes to sleep after 15 min inactivity"
**Solution:**
- Free tier Render services sleep after 15 min
- Upgrade to paid tier to keep running
- Or use other free host (Railway, Replit, etc.)

---

## Production Checklist

Before releasing to stores:

- [ ] All environment variables set (backend & mobile)
- [ ] Firestore security rules deployed
- [ ] Backend API deployed and accessible
- [ ] All tests passing (see testing checklist)
- [ ] Error messages are user-friendly
- [ ] Prayer times are accurate for your region
- [ ] QR codes generate correctly
- [ ] Push notifications working (optional)
- [ ] RTL text displays correctly for Arabic content
- [ ] App icons and splash screens customized
- [ ] Privacy policy and terms of service ready
- [ ] Analytics integrated (optional)
- [ ] Crashlytics enabled for crash reporting (optional)

---

## Next Steps

### Phase 2 Features (To Be Built)

- Voice messaging with streaming
- Badge unlock notifications and sounds
- Advanced push notifications (prayer reminders 15 min before)
- Confetti animation for top 3 finalized rankings
- Masjid admin dashboard for moderation

### Phase 3 Features

- Daily Dhikr counter widget
- Verse of the Day (Quran API integration)
- Morning/Evening Azkar with traditional supplications
- Ramadan mode with Tarawih tracking
- Multi-language support (Arabic UI, Urdu, etc.)
- Play Store & App Store release process

---

## Support

**Documentation:**
- Backend API: See `docs/API_DOCUMENTATION.md`
- Mobile App: See `docs/MOBILE_APP_ARCHITECTURE.md`
- Architecture: See main `README.md`

**Common Issues Repository:**
- Create issue on GitHub with error message and device/OS
- Check existing issues for similar problems

**Contact for Help:**
- Discord community (if available)
- Email: support@masjidconnect.com

---

**Last Updated**: June 2025  
**Setup Version**: 1.0.0  
**Tested On**: Python 3.11, Node.js 18+, iOS/Android latest
