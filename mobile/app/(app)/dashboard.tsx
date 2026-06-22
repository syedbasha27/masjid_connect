/**
 * Dashboard / Home Screen
 */

import React, { useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  SafeAreaView,
} from 'react-native';
import { Text, Card, Button, Divider, ActivityIndicator } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { usePrayerTimes, useLeaderboard, useUserStats } from '../../hooks';
import { useAuthStore } from '../../stores/authStore';
import {
  PrayerCard,
  LeaderboardCard,
  StatsCard,
  FutureWidgetCard,
} from '../../components';
import { Colors, Spacing } from '../../constants';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function DashboardScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { prayerTimes, loading: prayerLoading } = usePrayerTimes(user?.masjidId || null);
  const { rankings, loading: rankingLoading } = useLeaderboard(user?.masjidId || null);
  const { stats, loading: statsLoading } = useUserStats(user?.uid || null, user?.masjidId || null);

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <Text>Loading...</Text>
      </SafeAreaView>
    );
  }

  const getFormattedDate = () => {
    const today = new Date();
    return today.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text variant="bodyMedium" style={styles.headerLabel}>
              🕌 {user.masjidName}
            </Text>
          </View>
          <Pressable onPress={() => router.push('/(app)/profile')}>
            <View style={styles.avatarPlaceholder}>
              <MaterialCommunityIcons
                name="account-circle"
                size={40}
                color={Colors.primary}
              />
            </View>
          </Pressable>
        </View>

        {/* Greeting Card */}
        <Card style={styles.greetingCard}>
          <Card.Content>
            <Text variant="headlineSmall" style={styles.greeting}>
              As-salamu alaykum, {user.fullName?.split(' ')[0]} 👋
            </Text>
            <Text variant="bodySmall" style={styles.date}>
              {getFormattedDate()}
            </Text>
          </Card.Content>
        </Card>

        {/* Today's Prayers */}
        <View style={styles.section}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Today's Prayers
          </Text>

          {prayerLoading ? (
            <ActivityIndicator color={Colors.primary} />
          ) : prayerTimes ? (
            <Card style={styles.prayerCard}>
              <Card.Content>
                <PrayerCard name="Fajr" time={prayerTimes.fajr} status="upcoming" />
                <PrayerCard
                  name="Dhuhr"
                  time={prayerTimes.dhuhr}
                  status="upcoming"
                />
                <PrayerCard name="Asr" time={prayerTimes.asr} status="active" />
                <PrayerCard
                  name="Maghrib"
                  time={prayerTimes.maghrib}
                  status="upcoming"
                />
                <PrayerCard
                  name="Isha"
                  time={prayerTimes.isha}
                  status="upcoming"
                />
              </Card.Content>
            </Card>
          ) : (
            <Card style={styles.prayerCard}>
              <Card.Content>
                <PrayerCard name="Fajr" time="05:10" status="upcoming" />
                <PrayerCard name="Dhuhr" time="12:30" status="upcoming" />
                <PrayerCard name="Asr" time="15:45" status="active" />
                <PrayerCard name="Maghrib" time="18:15" status="upcoming" />
                <PrayerCard name="Isha" time="19:45" status="upcoming" />
              </Card.Content>
            </Card>
          )}
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <StatsCard
            title="LIFETIME"
            value={user.lifetimePrayerCount}
            subtitle={`since ${new Date(user.joinedAt).toLocaleDateString()}`}
            backgroundColor={Colors.secondary}
          />
          <StatsCard
            title="THIS WEEK"
            value={`${stats?.weekCount || 12}/35`}
            subtitle="Fri → Fri"
            backgroundColor={Colors.accent}
          />
        </View>

        {/* Scan Button */}
        <Button
          mode="contained"
          onPress={() => router.push('/(app)/scan')}
          style={styles.scanButton}
          labelStyle={styles.scanButtonLabel}
          icon="qrcode-scan"
        >
          📷 Scan QR to Mark Salah
        </Button>

        {/* Leaderboard */}
        <View style={styles.section}>
          {rankingLoading ? (
            <ActivityIndicator color={Colors.primary} />
          ) : rankings ? (
            <LeaderboardCard
              rankings={rankings.rankings || []}
              currentUserId={user.uid}
              timeLeft="3d 14h"
              isFinalized={!rankings.isActive}
            />
          ) : (
            <LeaderboardCard
              rankings={[
                { rank: 1, userId: 'demo-user-2', fullName: 'Omar Example', count: 16 },
                { rank: 2, userId: user.uid, fullName: user.fullName, count: 12 },
                { rank: 3, userId: 'demo-user-3', fullName: 'Fatima Sample', count: 9 },
              ]}
              currentUserId={user.uid}
              timeLeft="3d 14h"
              isFinalized={false}
            />
          )}
        </View>

        {/* Future Features */}
        <View style={styles.section}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Coming Soon
          </Text>
          <FutureWidgetCard
            icon="meditation"
            title="Daily Dhikr Counter"
            description="Track your daily remembrances"
          />
          <FutureWidgetCard
            icon="book-open-variant"
            title="Verse of the Day"
            description="Daily Quran verses"
          />
          <FutureWidgetCard
            icon="hands-pray"
            title="Morning/Evening Azkar"
            description="Traditional morning & evening supplications"
          />
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerLabel: {
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  greetingCard: {
    marginHorizontal: Spacing.lg,
    marginVertical: Spacing.lg,
    backgroundColor: Colors.primary,
  },
  greeting: {
    color: Colors.surface,
    fontWeight: '700',
  },
  date: {
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: Spacing.sm,
  },
  section: {
    marginHorizontal: Spacing.lg,
    marginVertical: Spacing.lg,
  },
  sectionTitle: {
    color: Colors.textPrimary,
    fontWeight: '700',
    marginBottom: Spacing.md,
  },
  prayerCard: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
  },
  statsRow: {
    flexDirection: 'row',
    marginHorizontal: Spacing.lg,
    gap: Spacing.lg,
    marginVertical: Spacing.lg,
  },
  scanButton: {
    marginHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.primary,
    marginBottom: Spacing.xl,
  },
  scanButtonLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
});
