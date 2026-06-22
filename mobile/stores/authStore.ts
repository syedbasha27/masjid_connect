/**
 * Zustand auth store for state management
 */

import { create } from 'zustand';
import { auth } from '../services/firebase';
import { User as FirebaseUser } from 'firebase/auth';

export interface User {
  uid: string;
  email: string;
  fullName: string;
  masjidId: string;
  masjidName: string;
  photoUrl: string;
  lifetimePrayerCount: number;
  bestWeekCount: number;
  currentStreak: number;
  perfectWeeks: number;
  badges: string[];
  joinedAt: Date;
  fcmToken?: string;
}

export interface AuthStore {
  // State
  firebaseUser: FirebaseUser | null;
  user: User | null;
  loading: boolean;
  error: string | null;
  isAuthenticated: boolean;

  // Auth Methods
  setFirebaseUser: (user: FirebaseUser | null) => void;
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  login: (firebaseUser: FirebaseUser) => Promise<void>;
  logout: () => Promise<void>;

  // Navigation State
  selectedMasjidId: string | null;
  setSelectedMasjidId: (masjidId: string) => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
  // Initial state
  firebaseUser: null,
  user: null,
  loading: true,
  error: null,
  isAuthenticated: false,
  selectedMasjidId: null,

  // Set Firebase User
  setFirebaseUser: (user: FirebaseUser | null) => {
    set({ firebaseUser: user });
    set({ isAuthenticated: !!user });
  },

  // Set User data
  setUser: (user: User | null) => set({ user }),

  // Loading state
  setLoading: (loading: boolean) => set({ loading }),

  // Error state
  setError: (error: string | null) => set({ error }),

  // Login
  login: async (firebaseUser: FirebaseUser) => {
    try {
      set({ loading: true, error: null });
      // User data is fetched from Firestore during onAuthStateChanged
      set({ firebaseUser, isAuthenticated: true });
    } catch (error: any) {
      set({ error: error.message || 'Login failed' });
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  // Logout
  logout: async () => {
    try {
      set({ loading: true });
      await auth.signOut();
      set({ firebaseUser: null, user: null, isAuthenticated: false });
    } catch (error: any) {
      set({ error: error.message || 'Logout failed' });
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  // Set selected masjid
  setSelectedMasjidId: (masjidId: string) => set({ selectedMasjidId: masjidId }),
}));
