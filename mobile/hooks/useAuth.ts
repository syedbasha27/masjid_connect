/**
 * Custom hooks for data fetching and state management
 */

import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useAuthStore } from '../stores/authStore';

// Hook for fetching prayer times
export function usePrayerTimes(masjidId: string | null) {
  const [prayerTimes, setPrayerTimes] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!masjidId) return;

    const fetchPrayerTimes = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await api.getPrayerTimes(masjidId);
        setPrayerTimes(response.data);
      } catch (err: any) {
        setError(err.message || 'Failed to fetch prayer times');
      } finally {
        setLoading(false);
      }
    };

    fetchPrayerTimes();
  }, [masjidId]);

  return { prayerTimes, loading, error };
}

// Hook for fetching leaderboard
export function useLeaderboard(masjidId: string | null) {
  const [rankings, setRankings] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!masjidId) return;

    const fetchRankings = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await api.getCurrentRankings(masjidId);
        setRankings(response.data);
      } catch (err: any) {
        setError(err.message || 'Failed to fetch rankings');
      } finally {
        setLoading(false);
      }
    };

    fetchRankings();
  }, [masjidId]);

  const refetch = async () => {
    if (!masjidId) return;
    try {
      const response = await api.getCurrentRankings(masjidId);
      setRankings(response.data);
    } catch (err: any) {
      setError(err.message || 'Failed to refetch rankings');
    }
  };

  return { rankings, loading, error, refetch };
}

// Hook for room messages
export function useRoomMessages(masjidId: string | null) {
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!masjidId) return;

    const fetchMessages = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await api.getRoomMessages(masjidId, 50);
        setMessages(response.data);
      } catch (err: any) {
        setError(err.message || 'Failed to fetch messages');
      } finally {
        setLoading(false);
      }
    };

    fetchMessages();
  }, [masjidId]);

  const sendMessage = async (senderId: string, content: string) => {
    if (!masjidId) return;
    try {
      const response = await api.sendTextMessage(masjidId, senderId, content);
      // Refetch messages
      const messagesResponse = await api.getRoomMessages(masjidId, 50);
      setMessages(messagesResponse.data);
      return response.data;
    } catch (err: any) {
      setError(err.message || 'Failed to send message');
      throw err;
    }
  };

  const sendVoiceMessage = async (senderId: string, storageUrl: string, duration: number) => {
    if (!masjidId) return;
    try {
      const response = await api.sendVoiceMessage(masjidId, senderId, storageUrl, duration);
      // Refetch messages
      const messagesResponse = await api.getRoomMessages(masjidId, 50);
      setMessages(messagesResponse.data);
      return response.data;
    } catch (err: any) {
      setError(err.message || 'Failed to send voice message');
      throw err;
    }
  };

  return { messages, loading, error, sendMessage, sendVoiceMessage };
}

// Hook for user stats
export function useUserStats(userId: string | null, masjidId: string | null = null) {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;

    const fetchStats = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await api.getUserStats(userId, masjidId || undefined);
        setStats(response.data);
      } catch (err: any) {
        setError(err.message || 'Failed to fetch user stats');
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [userId]);

  return { stats, loading, error };
}

// Hook for auth state
export function useAuth() {
  const { firebaseUser, user, isAuthenticated, loading } = useAuthStore();
  const [authCheckComplete, setAuthCheckComplete] = useState(false);

  useEffect(() => {
    // Check if we need to load user from Firestore
    if (firebaseUser && !user) {
      // This would be handled by the root layout
    }
    setAuthCheckComplete(true);
  }, [firebaseUser, user]);

  return {
    firebaseUser,
    user,
    isAuthenticated,
    loading,
    authCheckComplete,
  };
}
