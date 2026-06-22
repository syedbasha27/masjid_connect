/**
 * Launch Screen (Auth Flow Entry)
 */

import React from 'react';
import { View, StyleSheet, Image } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../stores/authStore';
import { Colors, Spacing } from '../../constants';

export default function LaunchScreen() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();

  React.useEffect(() => {
    if (isAuthenticated) {
      router.replace('/(app)/dashboard');
    }
  }, [isAuthenticated]);

  return (
    <View style={styles.container}>
      {/* Background Pattern */}
      <View style={styles.background} />

      {/* Content */}
      <View style={styles.content}>
        {/* Logo & Title */}
        <View style={styles.header}>
          <Text variant="displaySmall" style={styles.appName}>
            MasjidConnect
          </Text>
          <Text variant="bodyLarge" style={styles.subtitle}>
            أَقِيمُوا الصَّلَاةَ
          </Text>
          <Text variant="bodySmall" style={styles.subtitleEnglish}>
            Establish the prayer
          </Text>
        </View>

        {/* Main Buttons */}
        <View style={styles.buttons}>
          <Button
            mode="contained"
            onPress={() => router.push('/(auth)/find-masjid')}
            style={styles.primaryButton}
            labelStyle={styles.buttonLabel}
          >
            Login / Sign Up
          </Button>

          <Button
            mode="outlined"
            onPress={() => router.push('/(register)/register-masjid')}
            style={styles.secondaryButton}
            labelStyle={styles.outlineButtonLabel}
          >
            Register Masjid
          </Button>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text variant="bodySmall" style={styles.footerText}>
            A tool for consistency, not a replacement for sincerity
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.primary,
  },
  background: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    opacity: 0.1,
  },
  content: {
    flex: 1,
    padding: Spacing.xl,
    justifyContent: 'space-between',
    paddingTop: 100,
    paddingBottom: 50,
  },
  header: {
    alignItems: 'center',
  },
  appName: {
    color: Colors.surface,
    fontWeight: '700',
    marginBottom: Spacing.md,
  },
  subtitle: {
    color: Colors.accent,
    fontSize: 24,
    fontWeight: '600',
    marginBottom: Spacing.xs,
  },
  subtitleEnglish: {
    color: Colors.surface,
    opacity: 0.9,
  },
  buttons: {
    gap: Spacing.lg,
  },
  primaryButton: {
    paddingVertical: Spacing.md,
    backgroundColor: Colors.accent,
  },
  secondaryButton: {
    paddingVertical: Spacing.md,
    borderColor: Colors.surface,
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
  outlineButtonLabel: {
    color: Colors.surface,
    fontSize: 16,
    fontWeight: '700',
  },
  footer: {
    alignItems: 'center',
  },
  footerText: {
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});
