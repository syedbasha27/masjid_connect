/**
 * Badge Chip Component
 * Displays earned badges
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, Chip } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Spacing } from '../constants';

interface BadgeChipProps {
  badgeId: string;
  name: string;
  description?: string;
  earned?: boolean;
}

const BADGE_ICONS: { [key: string]: string } = {
  first_scan: 'star',
  fajr_champion: 'sunrise',
  warrior_7day: 'fire',
  consistent_30: 'trending-up',
  early_bird: 'weather-sunrise',
  top_3_weekly: 'medal',
};

const BadgeChip: React.FC<BadgeChipProps> = ({
  badgeId,
  name,
  description,
  earned = true,
}) => {
  const icon = BADGE_ICONS[badgeId] || 'badge';
  const opacity = earned ? 1 : 0.5;

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.badge,
          {
            backgroundColor: earned ? Colors.accent : Colors.textMuted,
            opacity,
          },
        ]}
      >
        <MaterialCommunityIcons
          name={icon as any}
          size={20}
          color={Colors.surface}
        />
      </View>
      <Text variant="bodySmall" style={[styles.badgeName, { opacity }]}>
        {name}
      </Text>
      {description && (
        <Text variant="labelSmall" style={[styles.description, { opacity }]}>
          {description}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginRight: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  badge: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  badgeName: {
    color: Colors.textPrimary,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  description: {
    color: Colors.textSecondary,
    textAlign: 'center',
    maxWidth: 80,
  },
});

export default BadgeChip;
