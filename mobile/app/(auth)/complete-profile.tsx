/**
 * Complete Profile Screen (Step 3)
 */

import React, { useState } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { TextInput, Button, Text, ActivityIndicator } from 'react-native-paper';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { api } from '../../services/api';
import { useAuthStore } from '../../stores/authStore';
import { Colors, Spacing } from '../../constants';

export default function CompleteProfileScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { setUser } = useAuthStore();
  
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const uid = params.uid as string;
  const masjidId = params.masjidId as string;

  const handleComplete = async () => {
    if (!fullName.trim()) {
      setError('Please enter your full name');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Call complete profile endpoint
      const response = await api.completeProfile(
        uid,
        fullName,
        masjidId,
        '' // FCM token would be obtained and passed here
      );

      // Store user data
      setUser({
        uid: response.data.uid,
        fullName: response.data.fullName,
        masjidId: response.data.masjidId,
        masjidName: response.data.masjidName,
        email: params.email as string,
        photoUrl: params.photoUrl as string,
        lifetimePrayerCount: 0,
        bestWeekCount: 0,
        currentStreak: 0,
        perfectWeeks: 0,
        badges: [],
        joinedAt: new Date(),
      });

      // Navigate to main app
      router.replace('/(app)/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to complete profile');
      console.error('Profile completion error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.header}>
        <Text variant="headlineSmall" style={styles.title}>
          Complete Your Profile
        </Text>
        <Text variant="bodyMedium" style={styles.subtitle}>
          This name will appear on your masjid's leaderboard
        </Text>
      </View>

      <View style={styles.content}>
        <View style={styles.card}>
          <Text variant="labelMedium" style={styles.label}>
            Full Name
          </Text>
          <TextInput
            mode="outlined"
            placeholder="Enter your full name"
            value={fullName}
            onChangeText={setFullName}
            style={styles.input}
            disabled={loading}
          />

          {error && (
            <Text style={styles.errorText}>{error}</Text>
          )}

          <Text variant="bodySmall" style={styles.hint}>
            ℹ️ Your name will be visible to other members of your masjid
          </Text>
        </View>
      </View>

      <View style={styles.footer}>
        <Button
          mode="contained"
          onPress={handleComplete}
          disabled={loading || !fullName.trim()}
          loading={loading}
          style={styles.button}
          labelStyle={styles.buttonLabel}
        >
          {loading ? 'Setting up...' : 'Complete Setup →'}
        </Button>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingTop: 20,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xl,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  title: {
    color: Colors.textPrimary,
    fontWeight: '700',
    marginBottom: Spacing.sm,
  },
  subtitle: {
    color: Colors.textSecondary,
  },
  content: {
    flex: 1,
    padding: Spacing.lg,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: Spacing.lg,
  },
  label: {
    color: Colors.textPrimary,
    fontWeight: '600',
    marginBottom: Spacing.sm,
  },
  input: {
    marginBottom: Spacing.lg,
    backgroundColor: Colors.background,
  },
  errorText: {
    color: Colors.error,
    fontSize: 12,
    marginBottom: Spacing.md,
  },
  hint: {
    color: Colors.textSecondary,
    fontStyle: 'italic',
  },
  footer: {
    padding: Spacing.lg,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  button: {
    paddingVertical: Spacing.md,
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
});
