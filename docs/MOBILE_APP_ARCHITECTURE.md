## MasjidConnect Mobile App — Component & Architecture Reference

### Table of Contents
1. [App Architecture](#app-architecture)
2. [Navigation Flow](#navigation-flow)
3. [Custom Hooks](#custom-hooks)
4. [Components Library](#components-library)
5. [State Management](#state-management)
6. [Services](#services)
7. [Data Flow](#data-flow)

---

## App Architecture

### Technology Stack

**Framework & Navigation:**
- React Native with Expo SDK
- Expo Router (file-based routing)
- TypeScript for type safety

**UI & Styling:**
- React Native Paper (Material Design 3)
- Custom constants for colors and theme
- StyleSheet for performance

**State Management:**
- Zustand (authStore) for global auth state
- Local component state for UI state
- React Query patterns in hooks

**Data Layer:**
- Firebase JS SDK (auth, database, storage, messaging)
- Axios-based APIClient for backend communication
- AsyncStorage for local caching

**Device Features:**
- expo-camera: QR code scanning
- expo-location: GPS and geolocation
- expo-av: Audio recording and playback
- expo-notifications: Push notifications
- expo-auth-session: Google OAuth

### Folder Structure

```
mobile/
├── app/                    # Expo Router pages (file-based routes)
│   ├── _layout.tsx        # Root layout with auth gate
│   ├── (auth)/            # Authentication flow screens
│   ├── (register)/        # Masjid registration screens
│   └── (app)/             # Main app screens with tabs
├── components/            # Reusable UI components
├── hooks/                 # Custom React hooks
├── services/              # API & Firebase integrations
├── stores/                # Zustand state stores
├── constants/             # Colors, typography, theme
└── types/                 # TypeScript interfaces (if separate)
```

---

## Navigation Flow

### Auth Flow (First Time Users)

```
Launch Screen (index.tsx)
  ↓
[Choose: Login or Register Masjid]
  ↓
  ├─→ Login Path:
  │   ├─ Find Masjid (find-masjid.tsx)
  │   ├─ Google Sign In (google-signin.tsx)
  │   ├─ Complete Profile (complete-profile.tsx)
  │   └─ Dashboard (main app)
  │
  └─→ Register Path:
      ├─ Register Masjid (register-masjid.tsx)
      ├─ QR Success (qr-success.tsx)
      └─ Find Masjid to proceed to login
```

### Main App Navigation (Authenticated)

```
Dashboard / Home (dashboard.tsx)
   ├─ Greeting Card
   ├─ Today's Prayers
   ├─ Stats
   ├─ Scan Button → Scan Screen
   ├─ Leaderboard
   └─ Coming Soon Widgets

Scan Screen (scan.tsx)
   ├─ Full-screen Camera
   ├─ Scanning Frame
   └─ Result Modal

Room / Community (room.tsx)
   ├─ Message List
   ├─ Voice Note Player
   └─ Message Input

Profile (profile.tsx)
   ├─ User Info
   ├─ Stats Card
   ├─ Badges
   ├─ Calendar Heatmap
   ├─ Settings
   └─ Sign Out
```

---

## Custom Hooks

All hooks are in `/mobile/hooks/useAuth.ts` and re-exported via `/mobile/hooks/index.ts`.

### useAuth()
**Purpose:** Get current authentication state and user info

```typescript
const {
  firebaseUser,      // Firebase user object (null if logged out)
  user,              // Firestore user document
  isAuthenticated,   // boolean
  loading,           // boolean
  authCheckComplete  // boolean (auth state loaded from Firebase)
} = useAuth();

// Usage:
if (!authCheckComplete) return <LoadingScreen />;
if (!isAuthenticated) return <AuthFlow />;
return <MainApp />;
```

**Behavior:**
- Runs `onAuthStateChanged` listener in root `_layout.tsx`
- Fetches user document from Firestore if authenticated
- Registers for push notifications
- Stores in Zustand authStore

---

### usePrayerTimes(masjidId)
**Purpose:** Fetch and manage prayer times for a masjid

```typescript
const {
  prayerTimes,      // {fajr, dhuhr, asr, maghrib, isha, date, cached}
  loading,          // boolean
  error,            // string | null
  refetch           // () => Promise<void>
} = usePrayerTimes(masjidId);

// Usage:
{prayerTimes?.fajr && (
  <Text>Fajr time: {prayerTimes.fajr}</Text>
)}
if (loading) return <ActivityIndicator />;
if (error) return <ErrorAlert message={error} />;
```

**Behavior:**
- Calls `GET /api/prayer-times/{masjidId}`
- Caches result for 24 hours
- Auto-refetch on component mount
- Subscribe to changes (for future real-time)

---

### useLeaderboard(masjidId)
**Purpose:** Fetch and manage current week's rankings

```typescript
const {
  rankings,         // [{rank, userId, fullName, count, isCurrent}, ...]
  loading,          // boolean
  error,            // string | null
  refetch           // () => Promise<void>
} = useLeaderboard(masjidId);

// Usage:
{rankings?.map(entry => (
  <LeaderboardCard
    key={entry.userId}
    rank={entry.rank}
    name={entry.fullName}
    count={entry.count}
    isCurrent={entry.isCurrent}
  />
))}
```

**Behavior:**
- Calls `GET /api/rankings/{masjidId}`
- Real-time listener on Firestore weeklyCampaigns
- Highlights current user entry
- Auto-refetch every 30 seconds

---

### useRoomMessages(masjidId)
**Purpose:** Fetch and manage masjid community messages

```typescript
const {
  messages,         // [{messageId, senderId, type, content, ...}, ...]
  loading,          // boolean
  error,            // string | null
  sendMessage,      // (content: string) => Promise<void>
  hasMore,          // boolean
  loadMore          // () => Promise<void>
} = useRoomMessages(masjidId);

// Usage:
<FlatList
  data={messages}
  renderItem={({item}) => (
    <MessageBubble
      sender={item.senderName}
      content={item.content}
      type={item.type}
    />
  )}
  onEndReached={() => hasMore && loadMore()}
/>

<TextInput
  onSubmitEditing={() => sendMessage(inputText)}
/>
```

**Behavior:**
- Calls `GET /api/room/{masjidId}/messages`
- Cursor-based pagination (before={timestamp})
- Real-time listener for new messages
- sendMessage POSTs to `/api/room/{masjidId}/message/text`

---

### useUserStats(userId)
**Purpose:** Fetch and manage user statistics

```typescript
const {
  stats,            // {uid, fullName, lifetimePrayerCount, bestWeekCount, ...}
  loading,          // boolean
  error,            // string | null
  refetch           // () => Promise<void>
} = useUserStats(userId);

// Usage:
<StatsCard
  lifetime={stats?.lifetimePrayerCount || 0}
  bestWeek={stats?.bestWeekCount || 0}
  streak={stats?.currentStreak || 0}
/>
```

**Behavior:**
- Calls `GET /api/room/{userId}/stats`
- Real-time listener on Firestore users document
- Includes badge data and calendar heatmap
- Auto-refetch on component mount

---

## Components Library

All components use centralized styling from `/mobile/constants/`. Import:

```typescript
import { PrayerCard, LeaderboardCard, /* ... */ } from '../components';
```

### 1. PrayerCard

Displays status of a single prayer time.

```typescript
<PrayerCard
  salatName="Fajr"
  time="04:30"
  status="completed"  // "completed" | "active" | "upcoming" | "missed"
  isSelected={false}
/>
```

**Props:**
- `salatName`: "Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"
- `time`: Time string in HH:MM format
- `status`: Prayer status
- `isSelected`: Highlight if true

**Styling:**
- Completed: ✅ icon + gray background
- Active: ⏳ icon + gold/amber background
- Upcoming: ⬜ icon + light background
- Missed: ❌ icon + red background

---

### 2. LeaderboardCard

Displays weekly rankings with top 3 highlighted.

```typescript
<LeaderboardCard
  rankings={[
    {rank: 1, fullName: "Muhammad Ali", count: 7, isCurrent: false},
    {rank: 2, fullName: "Ahmed Hassan", count: 5, isCurrent: true},
    ...
  ]}
  onRefresh={() => refetchRankings()}
/>
```

**Props:**
- `rankings`: Array of ranking entries
- `onRefresh`: Callback when user pulls to refresh

**Features:**
- Top 3 highlighted with medals (🥇🥈🥉)
- Current user highlighted with gold background
- Scrollable list for all participants
- Pull-to-refresh support

---

### 3. StatsCard

Displays dual stats (lifetime + weekly).

```typescript
<StatsCard
  lifetimeCount={127}
  weeklyCount={5}
  bestWeekCount={7}
  streak={3}
/>
```

**Props:**
- `lifetimeCount`: Total prayers ever
- `weeklyCount`: Prayers this week
- `bestWeekCount`: Best week ever
- `streak`: Current consecutive weeks

**Layout:**
```
┌─────────────────┐
│ 127 ┃ 5         │  Lifetime | Weekly
│ Prayers ┃ This Week │
├─────────────────┤
│ 7 ┃ 3         │  Best Week | Streak
│ Best ┃ Weeks    │
└─────────────────┘
```

---

### 4. BadgeChip

Displays a single badge with earned/locked state.

```typescript
<BadgeChip
  badgeId="first_scan"
  name="First Steps"
  description="Mark your first salah"
  icon="star-outline"
  isEarned={true}
  size="medium"
/>
```

**Props:**
- `badgeId`: Unique badge identifier
- `name`: Display name
- `description`: Tooltip text
- `icon`: Icon name (MaterialCommunityIcons)
- `isEarned`: Show as earned (filled) or locked (outline)
- `size`: "small" | "medium" | "large"

**Styling:**
- Earned: Filled icon + gold background + primary color
- Locked: Outline icon + gray background + disabled text

---

### 5. FutureWidgetCard

Placeholder for upcoming features (Phase 2/3).

```typescript
<FutureWidgetCard
  icon="counter"
  title="Dhikr Counter"
  description="Coming Soon"
  phase={2}
/>
```

**Props:**
- `icon`: Icon name
- `title`: Feature name
- `description`: "Coming Soon" or details
- `phase`: Phase number (2 or 3)

---

### 6. ScanResultModal

Full-screen modal showing QR scan results.

```typescript
<ScanResultModal
  visible={true}
  success={true}
  salatName="Fajr"
  message="Subhanallah! You prayed Fajr. You're now #2 this week!"
  newBadges={["fajr_champion"]}
  onClose={() => setVisible(false)}
/>
```

**Props:**
- `visible`: Show/hide modal
- `success`: Success or error state
- `salatName`: Prayer name
- `message`: Result message
- `newBadges`: Array of newly earned badge IDs
- `onClose`: Callback when modal dismissed

**Behavior:**
- Auto-dismisses after 3 seconds on success
- Shows error longer on failure
- Displays confetti animation on success
- Shows newly earned badges with animation

---

### 7. MasjidSearchInput

Debounced search with modal results.

```typescript
<MasjidSearchInput
  onSelect={(masjid) => {
    setSelectedMasjid(masjid);
    // Navigate or submit
  }}
  placeholder="Search masjid by name or location"
  disabled={false}
/>
```

**Props:**
- `onSelect`: Callback when user selects a masjid
- `placeholder`: Search placeholder
- `disabled`: Disable input

**Features:**
- Searches by name or city
- Shows distance if location provided
- Haversine-sorted results
- Modal results with member count
- "Create Masjid Instead" fallback if no results

---

### 8. VoiceNoteRecorder

Press-to-record microphone button with timer.

```typescript
<VoiceNoteRecorder
  maxDuration={60}
  onRecordingComplete={(uri) => {
    // URI is local file path
    // Upload to Firebase Storage
  }}
  onError={(error) => console.log(error)}
/>
```

**Props:**
- `maxDuration`: Max seconds (default: 60)
- `onRecordingComplete`: Callback with file URI
- `onError`: Error callback

**Features:**
- Press and hold to record
- Timer shows elapsed time
- Stops at maxDuration
- Visual feedback (waveform, timer color change)
- Local file save with timestamp

---

### 9. VoiceNotePlayer

Play/pause with progress bar.

```typescript
<VoiceNotePlayer
  uri="https://storage.googleapis.com/bucket/voice.mp3"
  duration={12}
  onError={() => {}}
/>
```

**Props:**
- `uri`: Absolute URL or local file path
- `duration`: Total duration in seconds
- `onError`: Error callback

**Features:**
- Play / pause controls
- Progress bar with seek
- Current time / total time display
- Auto-pause when unmount

---

### 10. SalahCalendar

GitHub-style contribution heatmap for prayer history.

```typescript
<SalahCalendar
  calendarData={{
    "2025-01-17": 5,
    "2025-01-18": 4,
    "2025-01-19": 0,
    // ...
  }}
  currentYear={2025}
  onDayPress={(date, count) => {
    // Show day details
  }}
/>
```

**Props:**
- `calendarData`: {date: prayerCount} object
- `currentYear`: Year to display
- `onDayPress`: Callback on cell tap

**Color Legend:**
- 0 prayers: Dark gray
- 1-2 prayers: Light green
- 3-4 prayers: Medium green
- 5 prayers: Dark green (primary color)

**Display:**
- 12-month heatmap
- Week rows, date columns
- Month labels
- Legend at bottom

---

## State Management

### Zustand AuthStore

Location: `/mobile/stores/authStore.ts`

```typescript
import { useAuthStore } from '../stores/authStore';

const {
  firebaseUser,      // Firebase User object
  user,              // Firestore user document
  isAuthenticated,   // boolean
  loading,           // boolean
  authCheckComplete, // boolean
  // Actions:
  setFirebaseUser,
  setUser,
  setLoading,
  setAuthCheckComplete,
  logout
} = useAuthStore();

// Or use in components:
const user = useAuthStore((state) => state.user);
const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
```

**Interfaces:**

```typescript
interface User {
  uid: string;
  fullName: string;
  email: string;
  masjidId: string;
  masjidName: string;
  photoUrl?: string;
  lifetimePrayerCount: number;
  bestWeekCount: number;
  currentStreak: number;
  perfectWeeks: number;
  badges: string[];
  joinedAt: Date;
}

interface AuthStore {
  firebaseUser: User | null;
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  authCheckComplete: boolean;
  setFirebaseUser: (user: User | null) => void;
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  setAuthCheckComplete: (complete: boolean) => void;
  logout: () => void;
}
```

---

## Services

### Firebase Service

Location: `/mobile/services/firebase.ts`

```typescript
import {
  auth,
  db,
  storage,
  messaging,
  googleProvider,
  getFCMToken
} from '../services/firebase';
```

**Exported Functions:**
- `initializeApp()`: Initialize Firebase (called in root layout)
- `getFCMToken()`: Get FCM token for push notifications
- `signOut()`: Sign out current user

**Exported Objects:**
- `auth`: Firebase Auth instance
- `db`: Firestore instance
- `storage`: Firebase Storage instance
- `messaging`: Firebase Cloud Messaging instance
- `googleProvider`: Google OAuth provider for expo-auth-session

---

### API Client Service

Location: `/mobile/services/api.ts`

```typescript
import { apiClient } from '../services/api';

// Example calls:
const result = await apiClient.checkMasjidExists({
  name: "Al-Noor",
  city: "New York",
  country: "United States"
});

const user = await apiClient.completeProfile({
  uid: "user_123",
  fullName: "Ahmed",
  masjidId: "MSJ-123",
  fcmToken: "token"
});

const prayers = await apiClient.getPrayerTimes("MSJ-123");

const scanResult = await apiClient.scanSalah({
  userId: "user_123",
  masjidId: "MSJ-123",
  qrData: "...",
  scanTime: new Date().toISOString()
});
```

**Available Methods:**
- Masjid: checkMasjidExists, registerMasjid, searchMasjids
- Auth: completeProfile, verifyUser
- Prayer Times: getPrayerTimes
- Salah: scanSalah
- Rankings: getCurrentRankings, getRankingHistory
- Room: getRoomMessages, sendTextMessage, sendVoiceMessage, getUserStats
- Utility: healthCheck

---

### Notifications Service

Location: `/mobile/services/notifications.ts`

```typescript
import {
  registerForPushNotificationsAsync,
  setupNotificationListeners,
  NotificationTemplates
} from '../services/notifications';

// Call in root layout:
useEffect(() => {
  registerForPushNotificationsAsync();
  setupNotificationListeners();
}, []);

// Access templates:
NotificationTemplates.prayerReminder(salatName, time);
NotificationTemplates.scanConfirmation(salatName);
// etc.
```

**Notification Types:**
- prayerReminder: 15 min before prayer
- scanConfirmation: After successful scan
- weekResults: Friday at campaign finalization
- top3Announcement: Announce new top 3
- campaignReminder: Start of new week
- roomMessage: New message from community

---

## Data Flow

### Authentication Flow

```
User launches app
└─ Root _layout.tsx
   └─ onAuthStateChanged listener
      └─ If signed in:
         └─ Fetch user doc from Firestore
         └─ Store in Zustand authStore
         └─ Register for FCM token
         └─ Setup notification listeners
         └─ Navigate to (app) home
      └─ If not signed in:
         └─ Navigate to (auth) launch screen
```

### Prayer Time Fetching

```
Component mounts (dashboard.tsx)
└─ usePrayerTimes(masjidId) hook
   └─ Fetch from /api/prayer-times/{masjidId}
   └─ Cache in Firestore prayerTimeCache
   └─ Store in component state
   └─ Render <PrayerCard> components
```

### QR Scan Flow

```
User navigates to scan.tsx
└─ Camera starts and requests permissions
└─ User scans QR code
└─ Barcode listener detects QR data
└─ POST /api/salah/scan
   └─ Backend validates (prayer time, duplicate, etc.)
   └─ Backend updates rankings, badges, stats
   └─ Return result
└─ Show <ScanResultModal>
   └─ Display result (success/error)
   └─ Show newly earned badges
   └─ Auto-dismiss and navigate to dashboard
```

### Leaderboard Real-time Update

```
Component mounts (dashboard.tsx)
└─ useLeaderboard(masjidId) hook
   └─ Fetch initial rankings from /api/rankings/{masjidId}
   └─ Setup Firestore listener on weeklyCampaigns/{campaignId}
   └─ Re-render on every Firestore update
└─ User completes scan in scan.tsx
   └─ API updates Firestore weeklyCampaigns doc
   └─ Firestore listener triggers
   └─ Dashboard re-renders with new rankings
   └─ Current user's rank updates live
```

### Message Sending

```
User composes message in room.tsx
└─ User taps send or mic button
   ├─ Text: Call sendMessage("text content")
   │  └─ POST /api/room/{masjidId}/message/text
   │  └─ Create Firestore document in masjidRooms
   │  └─ Firestore listener picks up new message
   │  └─ Messages array updates live
   └─ Voice: VoiceNoteRecorder saves file
      └─ Upload to Firebase Storage
      └─ Get download URL
      └─ POST /api/room/{masjidId}/message/voice
      └─ Create Firestore document
      └─ Firestore listener picks up new message
      └─ VoiceNotePlayer renders in message list
```

---

## Performance Optimization

### Memoization
- Components with large props use `React.memo()`
- useCallback for event handlers passed as props
- useMemo for expensive calculations

### Image Optimization
- Use Firebase Storage Image URLs with query params
- Resize avatars to 64px on download
- Cache images with react-native-fast-image (optional)

### List Performance
- FlatList with `maxToRenderPerBatch={10}`
- `windowSize={21}` (default)
- keyExtractor for unique keys
- Pagination for long lists

### API Caching
- Prayer times cached for 24 hours
- Rankings cached with 30-second auto-refresh interval
- Messages use pagination (don't keep all in memory)

---

## Debugging Tips

### Enable Redux DevTools Style Logging

```typescript
// In any hook:
console.log('Hook name:', {
  loading,
  error,
  data
});
```

### Firebase Emulator (Local Development)

```bash
# In firebase.ts:
if (__DEV__) {
  connectFirestoreEmulator(db, 'localhost', 8080);
  connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
}
```

### Expo DevTools

```bash
npx expo start --dev-client
# Shake device or press 'd' to open DevTools
```

---

**Last Updated**: June 2025  
**App Version**: 1.0.0 (Phase 1)  
**React Native**: Latest via Expo SDK
