/**
 * User Profile Screen
 */

import React from 'react';
import {
  View,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Pressable,
} from 'react-native';
import {
  Text,
  Card,
  Button,
  Divider,
  Dialog,
  Portal,
} from 'react-native-paper';
import { useRouter } from 'expo-router';
import { auth } from '../../services/firebase';
import { useAuthStore } from '../../stores/authStore';
import { useUserStats } from '../../hooks';
import { BadgeChip, SalahCalendar } from '../../components';
import { Colors, Spacing } from '../../constants';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const { stats } = useUserStats(user?.uid || null, user?.masjidId || null);
  const [signOutDialog, setSignOutDialog] = React.useState(false);

  const handleSignOut = async () => {
    try {
      await auth.signOut();
      await logout();
      router.replace('/(auth)');
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  if (!user) {
    return <SafeAreaView style={styles.container} />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <View style={styles.avatarContainer}>
            <View style={[styles.avatar, { backgroundColor: Colors.primary }]}>
              <Text style={styles.avatarText}>{user.fullName.charAt(0)}</Text>
            </View>
          </View>

          <Text variant="headlineSmall" style={styles.name}>
            {user.fullName}
          </Text>

          <Text variant="bodyMedium" style={styles.masjid}>
            🕌 {user.masjidName}
          </Text>

          <Text variant="bodySmall" style={styles.joinedDate}>
            Member since {new Date(user.joinedAt).toLocaleDateString()}
          </Text>
        </View>

        {/* Stats Card */}
        <View style={styles.section}>
          <Card style={styles.statsCard}>
            <Card.Content>
              <View style={styles.statRow}>
                <View style={styles.stat}>
                  <Text variant="headlineSmall" style={styles.statValue}>
                    {user.lifetimePrayerCount}
                  </Text>
                  <Text variant="labelSmall" style={styles.statLabel}>
                    Total Prayers
                  </Text>
                </View>

                <View style={styles.stat}>
                  <Text variant="headlineSmall" style={styles.statValue}>
                    {user.bestWeekCount}/35
                  </Text>
                  <Text variant="labelSmall" style={styles.statLabel}>
                    Best Week
                  </Text>
                </View>

                <View style={styles.stat}>
                  <Text variant="headlineSmall" style={styles.statValue}>
                    {user.currentStreak} 🔥
                  </Text>
                  <Text variant="labelSmall" style={styles.statLabel}>
                    Streak Days
                  </Text>
                </View>
              </View>

              <Divider style={styles.divider} />

              <View style={styles.statRow}>
                <View style={styles.stat}>
                  <Text variant="headlineSmall" style={styles.statValue}>
                    {user.perfectWeeks}
                  </Text>
                  <Text variant="labelSmall" style={styles.statLabel}>
                    Perfect Weeks
                  </Text>
                </View>
              </View>
            </Card.Content>
          </Card>
        </View>

        {/* Badges */}
        <View style={styles.section}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            🏆 Badges ({user.badges.length} earned)
          </Text>

          <View style={styles.badgesContainer}>
            {user.badges.length > 0 ? (
              user.badges.map((badgeId) => (
                <BadgeChip
                  key={badgeId}
                  badgeId={badgeId}
                  name={getBadgeName(badgeId)}
                  earned
                />
              ))
            ) : (
              <Text variant="bodySmall" style={styles.noBadges}>
                No badges yet. Keep praying! 💪
              </Text>
            )}
          </View>
        </View>

        {/* Calendar Heatmap */}
        {stats && (
          <View style={styles.section}>
            <SalahCalendar calendarData={stats.calendarData} />
          </View>
        )}

        {/* Settings */}
        <View style={styles.section}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Settings
          </Text>

          <Card style={styles.settingsCard}>
            <Card.Content>
              <SettingRow
                icon="map-marker-multiple"
                label="Change Masjid"
                onPress={() => {}}
              />
              <Divider style={styles.settingDivider} />
              <SettingRow
                icon="pencil"
                label="Edit Display Name"
                onPress={() => {}}
              />
              <Divider style={styles.settingDivider} />
              <SettingRow
                icon="bell"
                label="Notification Settings"
                onPress={() => {}}
              />
            </Card.Content>
          </Card>
        </View>

        {/* Sign Out */}
        <View style={styles.section}>
          <Button
            mode="outlined"
            onPress={() => setSignOutDialog(true)}
            style={styles.signOutButton}
            labelStyle={styles.signOutButtonLabel}
            icon="logout"
          >
            Sign Out
          </Button>
        </View>

        <View style={{ height: 50 }} />
      </ScrollView>

      {/* Sign Out Dialog */}
      <Portal>
        <Dialog
          visible={signOutDialog}
          onDismiss={() => setSignOutDialog(false)}
        >
          <Dialog.Title>Sign Out?</Dialog.Title>
          <Dialog.Content>
            <Text>Are you sure you want to sign out?</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setSignOutDialog(false)}>Cancel</Button>
            <Button onPress={handleSignOut}>Sign Out</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </SafeAreaView>
  );
}

const SettingRow = ({
  icon,
  label,
  onPress,
}: {
  icon: string;
  label: string;
  onPress: () => void;
}) => (
  <Pressable onPress={onPress} style={styles.settingRow}>
    <MaterialCommunityIcons
      name={icon as any}
      size={24}
      color={Colors.primary}
    />
    <Text variant="bodyMedium" style={styles.settingLabel}>
      {label}
    </Text>
    <MaterialCommunityIcons
      name="chevron-right"
      size={24}
      color={Colors.textSecondary}
    />
  </Pressable>
);

function getBadgeName(badgeId: string): string {
  const badgeNames: { [key: string]: string } = {
    first_scan: 'First Prayer',
    fajr_champion: 'Fajr Champion',
    warrior_7day: 'Salah Warrior',
    consistent_30: 'Consistent',
    early_bird: 'Early Bird',
    top_3_weekly: 'Top 3',
  };
  return badgeNames[badgeId] || badgeId;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  profileHeader: {
    backgroundColor: Colors.surface,
    paddingVertical: Spacing.xl,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  avatarContainer: {
    marginBottom: Spacing.lg,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: Colors.surface,
    fontSize: 32,
    fontWeight: '700',
  },
  name: {
    color: Colors.textPrimary,
    fontWeight: '700',
    marginBottom: Spacing.xs,
  },
  masjid: {
    color: Colors.primary,
    fontWeight: '600',
    marginBottom: Spacing.xs,
  },
  joinedDate: {
    color: Colors.textSecondary,
  },
  section: {
    marginHorizontal: Spacing.lg,
    marginVertical: Spacing.md,
  },
  sectionTitle: {
    color: Colors.textPrimary,
    fontWeight: '700',
    marginBottom: Spacing.md,
  },
  statsCard: {
    backgroundColor: Colors.surface,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  stat: {
    alignItems: 'center',
  },
  statValue: {
    color: Colors.primary,
    fontWeight: '700',
  },
  statLabel: {
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  divider: {
    marginVertical: Spacing.lg,
  },
  badgesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  noBadges: {
    color: Colors.textSecondary,
  },
  settingsCard: {
    backgroundColor: Colors.surface,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
  },
  settingLabel: {
    color: Colors.textPrimary,
    flex: 1,
    marginLeft: Spacing.md,
  },
  settingDivider: {
    marginVertical: 0,
  },
  signOutButton: {
    borderColor: Colors.error,
    paddingVertical: Spacing.md,
    marginTop: Spacing.lg,
  },
  signOutButtonLabel: {
    color: Colors.error,
  },
});

