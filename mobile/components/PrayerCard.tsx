/**
 * Prayer Card Component
 * Displays status of each Fard salah with time and icon
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Spacing } from '../constants';

interface PrayerCardProps {
  name: string;
  time: string;
  status: 'completed' | 'active' | 'upcoming' | 'missed';
}

const ICONS = {
  completed: { icon: 'check-circle', color: Colors.success },
  active: { icon: 'history', color: Colors.warning },
  upcoming: { icon: 'clock-outline', color: Colors.textMuted },
  missed: { icon: 'close-circle', color: Colors.error },
  default: { icon: 'help-circle', color: Colors.textMuted },
} as const;

const PrayerCard: React.FC<PrayerCardProps> = ({ name, time, status }) => {
  const { icon, color } = ICONS[status] ?? ICONS.default;

  return (
    <View style={styles.prayerRow}>
      <View style={styles.prayerInfo}>
        <Text variant="titleMedium" style={styles.prayerName}>
          {name}
        </Text>
        <Text variant="bodySmall" style={styles.prayerTime}>
          {time}
        </Text>
      </View>
      <MaterialCommunityIcons name={icon as React.ComponentProps<typeof MaterialCommunityIcons>['name']} size={32} color={color} />
    </View>
  );
};

const styles = StyleSheet.create({
  prayerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  prayerInfo: {
    flex: 1,
  },
  prayerName: {
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  prayerTime: {
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
});

export default PrayerCard;
