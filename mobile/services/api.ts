/**
 * API service for backend communication.
 * Demo mode returns local mock data so the app can run without a backend.
 */

const useDemoMode = (process.env.EXPO_PUBLIC_DEMO_MODE ?? 'true').toLowerCase() !== 'false';

type DemoResponse<T> = { data: T };

const demoMasjidId = 'MSJ-1001-DEMO';

const demoState = {
  user: {
    uid: 'demo-user-1',
    fullName: 'Ahmed Demo',
    email: 'demo@masjidconnect.local',
    masjidId: demoMasjidId,
    masjidName: 'Masjid Al-Noor Demo',
    photoUrl: '',
    lifetimePrayerCount: 127,
    bestWeekCount: 28,
    currentStreak: 4,
    perfectWeeks: 2,
    badges: ['first_scan', 'fajr_champion'],
    joinedAt: new Date().toISOString(),
  },
  rankings: {
    campaignId: `${demoMasjidId}_2026-W24`,
    masjidId: demoMasjidId,
    weekCycleId: '2026-W24',
    rankings: [
      { rank: 1, userId: 'demo-user-2', fullName: 'Omar Example', count: 16, isCurrent: false },
      { rank: 2, userId: 'demo-user-1', fullName: 'Ahmed Demo', count: 12, isCurrent: true },
      { rank: 3, userId: 'demo-user-3', fullName: 'Fatima Sample', count: 9, isCurrent: false },
    ],
    topThree: [],
    isActive: true,
    isFinalized: false,
    totalParticipants: 6,
  },
  messages: [
    {
      messageId: 'demo-message-1',
      senderId: 'demo-user-2',
      senderName: 'Omar Example',
      senderPhoto: '',
      type: 'text',
      content: 'Assalamu alaikum everyone. Welcome to the demo room.',
      duration: null,
      isPinned: true,
      timestamp: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
    },
    {
      messageId: 'demo-message-2',
      senderId: 'demo-user-3',
      senderName: 'Fatima Sample',
      senderPhoto: '',
      type: 'voice',
      content: 'https://example.com/demo-voice.mp3',
      duration: 12,
      isPinned: false,
      timestamp: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    },
  ],
};

function demoResponse<T = any>(data: T): Promise<DemoResponse<T>> {
  return Promise.resolve({ data });
}

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

async function apiRequest<T = any>(path: string, options?: RequestInit): Promise<DemoResponse<T>> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || errorData.message || `HTTP error! status: ${response.status}`);
  }
  const data = await response.json();
  return { data };
}

class APIClient {
  async checkMasjidExists(name: string, city: string, country: string) {
    if (useDemoMode) {
      const exists = name.toLowerCase().includes('demo') || city.toLowerCase().includes('new york');
      return demoResponse({ exists, masjid: exists ? { masjidId: demoMasjidId, name: 'Masjid Al-Noor Demo', city, country, memberCount: 18 } : null });
    }
    return apiRequest('/api/masjid/check-exists', {
      method: 'POST',
      body: JSON.stringify({ name, city, country }),
    });
  }

  async registerMasjid(name: string, country: string, city: string, area: string, coordinates: { lat: number; lng: number }, userId: string) {
    if (useDemoMode) {
      return demoResponse({
        masjidId: 'MSJ-2002-DEMO',
        qrCodeUrl: 'https://example.com/demo-qr.png',
        message: 'Masjid registered successfully in demo mode',
      });
    }
    return apiRequest('/api/masjid/register', {
      method: 'POST',
      body: JSON.stringify({ name, country, city, area, coordinates, userId }),
    });
  }

  async searchMasjids(q: string, lat?: number, lng?: number) {
    if (useDemoMode) {
      return demoResponse([
        { masjidId: demoMasjidId, name: 'Masjid Al-Noor Demo', city: 'New York', country: 'United States', distance: 0.8, coordinates: { lat: 40.758, lng: -73.9855 } },
        { masjidId: 'MSJ-2002-DEMO', name: 'Masjid Sunnah Demo', city: 'Brooklyn', country: 'United States', distance: 4.2, coordinates: { lat: 40.6782, lng: -73.9442 } },
      ]);
    }
    const params = new URLSearchParams({ q });
    if (lat !== undefined) params.append('lat', String(lat));
    if (lng !== undefined) params.append('lng', String(lng));
    return apiRequest(`/api/masjid/search?${params.toString()}`);
  }

  async completeProfile(uid: string, fullName: string, masjidId: string, fcmToken: string) {
    if (useDemoMode) {
      return demoResponse({ uid, fullName, masjidId, masjidName: 'Masjid Al-Noor Demo', success: true });
    }
    return apiRequest('/api/auth/complete-profile', {
      method: 'POST',
      body: JSON.stringify({ uid, fullName, masjidId, fcmToken }),
    });
  }

  async verifyUser(uid: string) {
    if (useDemoMode) {
      return demoResponse({ exists: true, ...demoState.user });
    }
    return apiRequest(`/api/auth/verify/${uid}`);
  }

  async getPrayerTimes(masjidId: string) {
    if (useDemoMode) {
      return demoResponse({
        date: new Date().toISOString().slice(0, 10),
        fajr: '05:10',
        dhuhr: '12:30',
        asr: '15:45',
        maghrib: '18:15',
        isha: '19:45',
        cached: true,
      });
    }
    return apiRequest(`/api/prayer-times/${masjidId}`);
  }

  async scanSalah(userId: string, masjidId: string, scanTimestamp: string, userLat: number, userLng: number) {
    if (useDemoMode) {
      return demoResponse({
        success: true,
        salatName: 'Asr',
        lifetimeCount: 128,
        weekCount: 13,
        currentRank: 2,
        newBadges: ['first_scan'],
        message: 'Demo scan accepted. This is preview data only.',
      });
    }
    return apiRequest('/api/salah/scan', {
      method: 'POST',
      body: JSON.stringify({ userId, masjidId, scanTimestamp, userLat, userLng }),
    });
  }

  async getCurrentRankings(masjidId: string) {
    if (useDemoMode) {
      return demoResponse(demoState.rankings);
    }
    return apiRequest(`/api/rankings/${masjidId}`);
  }

  async getRankingHistory(masjidId: string, limit?: number) {
    if (useDemoMode) {
      return demoResponse([
        { campaignId: `${masjidId}_2026-W23`, weekCycleId: '2026-W23', topThree: demoState.rankings.topThree, totalParticipants: 6, finalizedAt: new Date().toISOString() },
      ]);
    }
    const limitQuery = limit ? `?limit=${limit}` : '';
    return apiRequest(`/api/rankings/${masjidId}/history${limitQuery}`);
  }

  async getRoomMessages(masjidId: string, limit?: number, before?: string) {
    if (useDemoMode) {
      return demoResponse(demoState.messages); // Return messages array directly
    }
    const params = new URLSearchParams();
    if (limit !== undefined) params.append('limit', String(limit));
    if (before !== undefined) params.append('before', before);
    return apiRequest(`/api/room/${masjidId}/messages?${params.toString()}`);
  }

  async sendTextMessage(masjidId: string, senderId: string, content: string) {
    if (useDemoMode) {
      const message = { messageId: `demo-${Date.now()}`, timestamp: new Date().toISOString(), success: true };
      return demoResponse(message);
    }
    return apiRequest(`/api/room/${masjidId}/message/text`, {
      method: 'POST',
      body: JSON.stringify({ senderId, content }),
    });
  }

  async sendVoiceMessage(masjidId: string, senderId: string, storageUrl: string, duration: number) {
    if (useDemoMode) {
      return demoResponse({ messageId: `demo-${Date.now()}`, timestamp: new Date().toISOString(), success: true, duration });
    }
    return apiRequest(`/api/room/${masjidId}/message/voice`, {
      method: 'POST',
      body: JSON.stringify({ senderId, storageUrl, duration }),
    });
  }

  async getUserStats(userId: string, masjidId?: string) {
    if (useDemoMode) {
      return demoResponse({
        uid: demoState.user.uid,
        fullName: demoState.user.fullName,
        masjidName: demoState.user.masjidName,
        lifetimePrayerCount: demoState.user.lifetimePrayerCount,
        bestWeekCount: demoState.user.bestWeekCount,
        currentStreak: demoState.user.currentStreak,
        perfectWeeks: demoState.user.perfectWeeks,
        badges: demoState.user.badges,
        joinedAt: demoState.user.joinedAt,
        calendarData: {
          [new Date().toISOString().slice(0, 10)]: 5,
        },
      });
    }
    const mid = masjidId || 'default';
    return apiRequest(`/api/room/${mid}/user/stats?user_id=${userId}`);
  }

  async healthCheck() {
    if (useDemoMode) {
      return demoResponse({ status: 'ok', mode: 'demo' });
    }
    return apiRequest('/health');
  }
}

export const api = new APIClient();
