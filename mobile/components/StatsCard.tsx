/**
 * Stats Card Component
 * Displays user statistics in a clean card format
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, Card } from 'react-native-paper';
import { Colors, Spacing } from '../constants';

interface StatsCardProps {
  title: string;
  value: number | string;
  subtitle?: string;
  icon?: string;
  backgroundColor?: string;
}

const StatsCard: React.FC<StatsCardProps> = ({
  title,
  value,
  subtitle,
  backgroundColor = Colors.secondary,
}) => {
  return (
    <Card
      style={[
        styles.card,
        { backgroundColor },
      ]}
    >
      <Card.Content style={styles.content}>
        <Text variant="labelMedium" style={styles.title}>
          {title}
        </Text>
        <Text
          variant="headlineMedium"
          style={styles.value}
        >
          {value}
        </Text>
        {subtitle && (
          <Text variant="bodySmall" style={styles.subtitle}>
            {subtitle}
          </Text>
        )}
      </Card.Content>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: 12,
    justifyContent: 'center',
    minHeight: 100,
    elevation: 2,
  },
  content: {
    padding: Spacing.lg,
  },
  title: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontWeight: '600',
    textTransform: 'uppercase',
    fontSize: 11,
    letterSpacing: 0.5,
  },
  value: {
    color: Colors.surface,
    fontWeight: '700',
    marginTop: Spacing.xs,
  },
  subtitle: {
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: Spacing.sm,
  },
});

export default StatsCard;
