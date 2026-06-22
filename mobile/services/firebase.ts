/**
 * Firebase setup and configuration.
 * In demo mode this file exposes lightweight stubs so the app can run without keys.
 */
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const useDemoMode = (process.env.EXPO_PUBLIC_DEMO_MODE ?? 'true').toLowerCase() !== 'false';

type DemoAuth = {
  currentUser: null;
  signOut: () => Promise<void>;
};

type DemoService = Record<string, never>;

const demoAuth: DemoAuth = {
  currentUser: null,
  signOut: async () => undefined,
};

const demoProvider = {
  addScope: () => undefined,
};

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

let app;
let realAuth: any = {};
let realDb: any = {};
let realStorage: any = {};
let realProvider: any = {};

if (!useDemoMode) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    realAuth = getAuth(app);
    realDb = getFirestore(app);
    realStorage = getStorage(app);
    realProvider = new GoogleAuthProvider();
  } catch (error) {
    console.warn('Firebase client SDK initialization failed (check environment variables):', error);
  }
}

export const auth = useDemoMode ? demoAuth : realAuth;
export const db = useDemoMode ? ({} as DemoService) : realDb;
export const storage = useDemoMode ? ({} as DemoService) : realStorage;
export const googleProvider = useDemoMode ? demoProvider : realProvider;
export const messaging = useDemoMode ? ({} as DemoService) : ({} as DemoService);

export async function getFCMToken(): Promise<string | null> {
  return null;
}

export default useDemoMode ? { name: 'demo-firebase-app' } : app;
