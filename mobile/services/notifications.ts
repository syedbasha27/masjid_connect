/**
 * Push notifications setup and handlers
 */

import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';

// Set notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export async function registerForPushNotificationsAsync() {
  let token: string | undefined;

  try {
    const projectId = Constants.expoConfig?.extra?.eas?.projectId;

    if (projectId) {
      token = (
        await Notifications.getExpoPushTokenAsync({
          projectId,
        })
      ).data;
    }

    if (token) {
      return token;
    }
  } catch (error) {
    console.error('Error getting push token:', error);
  }

  return null;
}

export function setupNotificationListeners() {
  // Handle notifications when app is in foreground
  const foregroundListener = Notifications.addNotificationReceivedListener((notification) => {
    console.log('Notification received:', notification);
  });

  // Handle notification taps
  const responseListener = Notifications.addNotificationResponseReceivedListener((response) => {
    console.log('Notification response:', response);
  });

  return () => {
    foregroundListener.remove();
    responseListener.remove();
  };
}

// Notification templates
export const NotificationTemplates = {
  prayerReminder: (salatName: string, minutes: number) => ({
    title: '🕌 Prayer Reminder',
    body: `${salatName} in ${minutes} minutes — Head to the masjid!`,
  }),

  scanConfirmation: (salatName: string, weekCount: number, rank: number) => ({
    title: '✅ Salah Marked',
    body: `${salatName} marked! Week total: ${weekCount} prayers · Rank #${rank}`,
  }),

  weekResults: (topName: string, topCount: number) => ({
    title: '📊 Week Results',
    body: `${topName} topped with ${topCount} prayers!`,
  }),

  topThreeAnnounce: (rank: number) => ({
    title: '🏆 Congratulations!',
    body: `You ranked #${rank} this week! MashaAllah!`,
  }),

  campaignReminder: () => ({
    title: '⏰ Last Day!',
    body: 'Last day of the week campaign! Catch up before Friday!',
  }),

  roomMessage: (senderName: string, content: string) => ({
    title: `💬 ${senderName}`,
    body: content.substring(0, 50),
  }),
};
