/**
 * Leaderboard Card Component
 * Displays weekly rankings with top 3 highlighted
 */

import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Card, Divider } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Spacing } from '../constants';

interface RankingEntry {
  rank: number;
  fullName: string;
  count: number;
  userId: string;
}

interface LeaderboardCardProps {
  rankings: RankingEntry[];
  currentUserId?: string;
  timeLeft?: string;
  isFinalized?: boolean;
}

function RankingRow({ rank, fullName, count, isCurrentUser = false }: { rank: number; fullName: string; count: number; isCurrentUser?: boolean }) {
  const crown = rank === 1 ? '👑' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`;

  return (
    <View style={[styles.rankingRow, isCurrentUser && styles.currentUserHighlight]}>
      <View style={styles.rankInfo}>
        <Text style={styles.rankNumber}>{crown}</Text>
      </View>
      <View style={styles.nameSection}>
        <Text variant="titleSmall" style={[styles.name, isCurrentUser && styles.currentUserName]}>
          {fullName}
        </Text>
      </View>
      <View style={styles.countSection}>
        <Text variant="labelLarge" style={[styles.count, isCurrentUser && styles.currentUserCount]}>
          {count}
        </Text>
      </View>
      {isCurrentUser && <Text style={styles.youLabel}>← You</Text>}
    </View>
  );
}

const LeaderboardCard: React.FC<LeaderboardCardProps> = ({
  rankings,
  currentUserId,
  timeLeft = 'Fri 00:00',
  isFinalized = false,
}) => {
  const topThree = rankings.slice(0, 3);
  const others = rankings.slice(3);
  const currentUserRank = rankings.find((r) => r.userId === currentUserId);

  return (
    <Card style={styles.card}>
      <Card.Content>
        <View style={styles.header}>
          <Text variant="headlineSmall" style={styles.title}>
            🏆 Weekly Leaderboard
          </Text>
        </View>

        <Text variant="bodySmall" style={styles.subtitle}>
          {isFinalized ? '✓ Week Finalized' : `Resets Friday • Ends in ${timeLeft}`}
        </Text>

        <View style={styles.topThreeContainer}>
          {topThree.map((entry) => (
            <RankingRow key={entry.userId} {...entry} />
          ))}
        </View>

        <Divider style={styles.divider} />

        {currentUserRank && currentUserRank.rank > 3 && (
          <>
            <RankingRow {...currentUserRank} isCurrentUser />
            <Divider style={styles.divider} />
          </>
        )}

        <ScrollView
          style={styles.othersContainer}
          scrollEnabled={others.length > 5}
          nestedScrollEnabled
        >
          {others.map((entry) => (
            entry.rank > 3 && (
              <RankingRow key={entry.userId} {...entry} />
            )
          ))}
        </ScrollView>
      </Card.Content>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    elevation: 2,
  },
  header: {
    marginBottom: Spacing.md,
  },
  title: {
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  subtitle: {
    color: Colors.textSecondary,
    marginBottom: Spacing.lg,
  },
  topThreeContainer: {
    marginBottom: Spacing.lg,
  },
  rankingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  currentUserHighlight: {
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.md,
    borderRadius: 8,
    marginVertical: Spacing.sm,
    borderBottomWidth: 0,
  },
  rankInfo: {
    width: 40,
    alignItems: 'center',
  },
  rankNumber: {
    fontSize: 16,
    fontWeight: '700',
  },
  nameSection: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  name: {
    color: Colors.textPrimary,
  },
  currentUserName: {
    color: Colors.primary,
    fontWeight: '700',
  },
  countSection: {
    alignItems: 'flex-end',
  },
  count: {
    color: Colors.accent,
    fontWeight: '700',
  },
  currentUserCount: {
    color: Colors.primary,
  },
  youLabel: {
    color: Colors.success,
    fontWeight: '700',
    marginLeft: Spacing.md,
    fontSize: 12,
  },
  divider: {
    marginVertical: Spacing.md,
  },
  othersContainer: {
    maxHeight: 150,
  },
});

export default LeaderboardCard;
