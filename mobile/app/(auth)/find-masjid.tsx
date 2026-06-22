/**
 * Find Masjid Screen (Sign Up Step 1)
 */

import React, { useState } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { Button, Text, ActivityIndicator } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../stores/authStore';
import { MasjidSearchInput } from '../../components';
import { Colors, Spacing } from '../../constants';

interface MasjidResult {
  masjidId: string;
  name: string;
  city: string;
  country: string;
}

export default function FindMasjidScreen() {
  const router = useRouter();
  const { setSelectedMasjidId } = useAuthStore();
  const [selectedMasjid, setSelectedMasjid] = useState<MasjidResult | null>(null);
  const [loading, setLoading] = useState(false);

  const handleMasjidSelect = (masjid: MasjidResult) => {
    setSelectedMasjid(masjid);
  };

  const handleContinue = () => {
    if (selectedMasjid) {
      setSelectedMasjidId(selectedMasjid.masjidId);
      router.push({
        pathname: '/(auth)/google-signin',
        params: { masjidId: selectedMasjid.masjidId },
      });
    }
  };

  const handleCreateMasjid = () => {
    router.push('/(register)/register-masjid');
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.header}>
        <Text variant="headlineSmall" style={styles.title}>
          Find Your Masjid
        </Text>
        <Text variant="bodyMedium" style={styles.subtitle}>
          Search for your local masjid or register a new one
        </Text>
      </View>

      <View style={styles.content}>
        <MasjidSearchInput
          onSelect={handleMasjidSelect}
          placeholder="Search by masjid name, city..."
        />

        {selectedMasjid && (
          <View style={styles.selectedCard}>
            <Text variant="titleSmall" style={styles.selectedLabel}>
              📌 Selected Masjid
            </Text>
            <Text variant="bodyLarge" style={styles.selectedName}>
              {selectedMasjid.name}
            </Text>
            <Text variant="bodySmall" style={styles.selectedLocation}>
              {selectedMasjid.city}, {selectedMasjid.country}
            </Text>
          </View>
        )}

        {!selectedMasjid && (
          <View style={styles.emptyState}>
            <Text variant="bodyMedium" style={styles.emptyText}>
              Masjid not found?
            </Text>
            <Button
              mode="text"
              onPress={handleCreateMasjid}
              labelStyle={styles.linkButton}
            >
              Be the first to register it
            </Button>
          </View>
        )}
      </View>

      <View style={styles.footer}>
        <Button
          mode="contained"
          onPress={handleContinue}
          disabled={!selectedMasjid || loading}
          loading={loading}
          style={styles.continueButton}
          labelStyle={styles.buttonLabel}
        >
          Continue →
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
  selectedCard: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    padding: Spacing.lg,
    marginTop: Spacing.lg,
  },
  selectedLabel: {
    color: Colors.surface,
    marginBottom: Spacing.sm,
  },
  selectedName: {
    color: Colors.surface,
    fontWeight: '700',
    marginBottom: Spacing.xs,
  },
  selectedLocation: {
    color: 'rgba(255, 255, 255, 0.8)',
  },
  emptyState: {
    alignItems: 'center',
    marginTop: Spacing.xl,
  },
  emptyText: {
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
  },
  linkButton: {
    color: Colors.primary,
  },
  footer: {
    padding: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  continueButton: {
    paddingVertical: Spacing.md,
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
});
