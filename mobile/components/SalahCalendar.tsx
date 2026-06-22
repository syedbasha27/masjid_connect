/**
 * Salah History Calendar Heatmap Component
 */

import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text } from 'react-native-paper';
import { Colors, Spacing } from '../constants';

interface SalahCalendarProps {
  calendarData: { [dayKey: string]: number };
  currentMonth?: string;
}

const SalahCalendar: React.FC<SalahCalendarProps> = ({
  calendarData = {},
  currentMonth = new Date().toLocaleString('default', { month: 'long', year: 'numeric' }),
}) => {
  const getDays = () => {
    const days = [];
    const now = new Date();
    const month = now.getMonth();
    const year = now.getFullYear();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    // Add empty cells for days before month starts
    for (let i = 0; i < firstDay.getDay(); i++) {
      days.push({ date: null, dayOfMonth: '', count: 0 });
    }

    // Add days of month
    for (let i = 1; i <= lastDay.getDate(); i++) {
      const date = new Date(year, month, i);
      const yearStr = date.getFullYear();
      const monthStr = String(date.getMonth() + 1).padStart(2, '0');
      const dayStr = String(date.getDate()).padStart(2, '0');
      const dayKey = `${yearStr}-${monthStr}-${dayStr}`;
      const count = calendarData[dayKey] || 0;
      days.push({
        date,
        dayOfMonth: i.toString(),
        count,
      });
    }

    return days;
  };

  const getColor = (count: number) => {
    if (count === 0) return Colors.background;
    if (count <= 2) return '#C8E6C9';
    if (count <= 4) return '#81C784';
    return Colors.primary;
  };

  const days = getDays();
  const weeks = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }

  return (
    <View style={styles.container}>
      <Text variant="titleMedium" style={styles.monthTitle}>
        Salah Consistency — {currentMonth}
      </Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View>
          {/* Day headers */}
          <View style={styles.dayHeaders}>
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
              <Text key={day} style={styles.dayHeader}>
                {day}
              </Text>
            ))}
          </View>

          {/* Calendar grid */}
          {weeks.map((week, weekIndex) => (
            <View key={weekIndex} style={styles.week}>
              {week.map((day, dayIndex) => (
                <View
                  key={dayIndex}
                  style={[
                    styles.day,
                    {
                      backgroundColor: day.date ? getColor(day.count) : 'transparent',
                    },
                  ]}
                >
                  {day.date && (
                    <Text style={styles.dayNumber}>{day.dayOfMonth}</Text>
                  )}
                </View>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Legend */}
      <View style={styles.legend}>
        <View style={styles.legendRow}>
          <View style={[styles.legendBox, { backgroundColor: Colors.background }]} />
          <Text variant="labelSmall" style={styles.legendText}>
            0
          </Text>
        </View>
        <View style={styles.legendRow}>
          <View style={[styles.legendBox, { backgroundColor: '#C8E6C9' }]} />
          <Text variant="labelSmall" style={styles.legendText}>
            1–2
          </Text>
        </View>
        <View style={styles.legendRow}>
          <View style={[styles.legendBox, { backgroundColor: '#81C784' }]} />
          <Text variant="labelSmall" style={styles.legendText}>
            3–4
          </Text>
        </View>
        <View style={styles.legendRow}>
          <View style={[styles.legendBox, { backgroundColor: Colors.primary }]} />
          <Text variant="labelSmall" style={styles.legendText}>
            5
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: Spacing.lg,
  },
  monthTitle: {
    color: Colors.textPrimary,
    fontWeight: '700',
    marginBottom: Spacing.lg,
  },
  dayHeaders: {
    flexDirection: 'row',
    marginBottom: Spacing.sm,
  },
  dayHeader: {
    width: 30,
    height: 30,
    textAlign: 'center',
    color: Colors.textSecondary,
    fontWeight: '600',
    fontSize: 10,
  },
  week: {
    flexDirection: 'row',
    marginBottom: Spacing.sm,
  },
  day: {
    width: 30,
    height: 30,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dayNumber: {
    fontSize: 9,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    marginTop: Spacing.lg,
    paddingTop: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: Spacing.xl,
  },
  legendBox: {
    width: 12,
    height: 12,
    borderRadius: 2,
    marginRight: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  legendText: {
    color: Colors.textSecondary,
  },
});

export default SalahCalendar;
