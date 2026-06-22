/**
 * Root Layout with Auth Gate
 */

import React, { useEffect, useState } from 'react';
import { PaperProvider } from 'react-native-paper';
import { Stack } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { useAuthStore } from '../stores/authStore';
import { Theme } from '../constants/theme';
import { auth, db } from '../services/firebase';
import { registerForPushNotificationsAsync, setupNotificationListeners } from '../services/notifications';

const useDemoMode = (process.env.EXPO_PUBLIC_DEMO_MODE ?? 'true').toLowerCase() !== 'false';

export default function RootLayout() {
  const { setFirebaseUser, setUser, setLoading } = useAuthStore();
  const [authInitialized, setAuthInitialized] = useState(false);

  useEffect(() => {
    if (useDemoMode) {
      setFirebaseUser({ uid: 'demo-user-1' } as any);
      setUser({
        uid: 'demo-user-1',
        fullName: 'Ahmed Demo',
        email: 'demo@masjidconnect.local',
        masjidId: 'MSJ-1001-DEMO',
        masjidName: 'Masjid Al-Noor Demo',
        photoUrl: '',
        lifetimePrayerCount: 127,
        bestWeekCount: 28,
        currentStreak: 4,
        perfectWeeks: 2,
        badges: ['first_scan', 'fajr_champion'],
        joinedAt: new Date(),
      } as any);
      setLoading(false);
      setAuthInitialized(true);
      return undefined;
    }

    // Setup notification listeners
    const unsubscribeNotifications = setupNotificationListeners();

    // Setup Firebase Auth listener
    const unsubscribeAuth = onAuthStateChanged(auth as any, async (firebaseUser) => {
      setFirebaseUser(firebaseUser);
      if (firebaseUser) {
        try {
          const userDocRef = doc(db as any, 'users', firebaseUser.uid);
          const userSnap = await getDoc(userDocRef);
          if (userSnap.exists()) {
            setUser(userSnap.data() as any);
          } else {
            setUser(null);
          }
        } catch (error) {
          console.error('Error fetching user profile from Firestore:', error);
          setUser(null);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
      setAuthInitialized(true);
    });

    return () => {
      unsubscribeAuth();
      unsubscribeNotifications();
    };
  }, []);

  if (!authInitialized) {
    return null; // Or show splash screen
  }

  return (
    <PaperProvider theme={Theme}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#F8F9FA' },
        }}
      >
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(register)" options={{ headerShown: false }} />
        <Stack.Screen name="(app)" options={{ headerShown: false }} />
      </Stack>
    </PaperProvider>
  );
}

