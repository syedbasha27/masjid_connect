/**
 * QR Code Success Screen
 */

import React from 'react';
import { View, StyleSheet, Image } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { Colors, Spacing } from '../../constants';

export default function QRSuccessScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const masjidId = params.masjidId as string;
  const qrCodeUrl = params.qrCodeUrl as string;
  const existingMasjid = params.existingMasjid ? JSON.parse(params.existingMasjid as string) : null;

  const handleDownload = async () => {
    // In production, download the QR code image
    alert('QR Code downloaded to your device');
  };

  const handleShare = async () => {
    try {
      if (qrCodeUrl) {
        await Sharing.shareAsync(qrCodeUrl, {
          mimeType: 'image/png',
          dialogTitle: 'Share QR Code',
        });
      }
    } catch (error) {
      console.error('Error sharing:', error);
      alert('Could not share QR code');
    }
  };

  const handleContinueSignUp = () => {
    if (existingMasjid) {
      router.push({
        pathname: '/(auth)/find-masjid',
        params: { preselectedMasjidId: existingMasjid.masjidId },
      });
    } else {
      router.push('/(auth)/find-masjid');
    }
  };

  if (existingMasjid) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text variant="headlineSmall" style={styles.title}>
            Masjid Already Registered
          </Text>
        </View>

        <View style={styles.content}>
          <View style={styles.alertCard}>
            <Text variant="titleSmall" style={styles.alertTitle}>
              This masjid is already registered! 🕌
            </Text>
            <Text variant="bodySmall" style={styles.alertText}>
              {existingMasjid.name} in {existingMasjid.city} is already part of
              the network.
            </Text>
            <Text variant="bodySmall" style={styles.alertText}>
              Ask your imam for the QR code, or continue to join as a member.
            </Text>
          </View>
        </View>

        <View style={styles.footer}>
          <Button
            mode="contained"
            onPress={handleContinueSignUp}
            style={styles.button}
            labelStyle={styles.buttonLabel}
          >
            Find My Masjid Instead
          </Button>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text variant="headlineSmall" style={styles.title}>
          ✅ Masjid Registered!
        </Text>
      </View>

      <View style={styles.content}>
        <Text variant="titleSmall" style={styles.subtitle}>
          {masjidId}
        </Text>

        {qrCodeUrl && (
          <Image
            source={{ uri: qrCodeUrl }}
            style={styles.qrCode}
            resizeMode="contain"
          />
        )}

        <View style={styles.instructionCard}>
          <Text variant="bodySmall" style={styles.instructionText}>
            Print this QR code and stick it inside your masjid. Members will
            scan it after every Fard salah to mark their prayer!
          </Text>
        </View>
      </View>

      <View style={styles.footer}>
        <Button
          mode="outlined"
          onPress={handleDownload}
          style={styles.secondaryButton}
          labelStyle={styles.buttonLabel}
          icon="download"
        >
          Download QR Code
        </Button>

        <Button
          mode="outlined"
          onPress={handleShare}
          style={styles.secondaryButton}
          labelStyle={styles.buttonLabel}
          icon="share-variant"
        >
          Share QR Code
        </Button>

        <Button
          mode="contained"
          onPress={handleContinueSignUp}
          style={styles.button}
          labelStyle={styles.buttonLabel}
        >
          Continue to Sign Up
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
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
  },
  content: {
    flex: 1,
    padding: Spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  subtitle: {
    color: Colors.textSecondary,
    marginBottom: Spacing.lg,
    fontFamily: 'Courier New',
  },
  qrCode: {
    width: 250,
    height: 250,
    marginBottom: Spacing.xl,
  },
  alertCard: {
    backgroundColor: Colors.warning,
    borderRadius: 12,
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  alertTitle: {
    color: Colors.surface,
    fontWeight: '700',
    marginBottom: Spacing.sm,
  },
  alertText: {
    color: Colors.surface,
    marginBottom: Spacing.sm,
    lineHeight: 20,
  },
  instructionCard: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: Spacing.lg,
    borderLeftWidth: 4,
    borderLeftColor: Colors.primary,
  },
  instructionText: {
    color: Colors.textPrimary,
    lineHeight: 20,
  },
  footer: {
    padding: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.surface,
    gap: Spacing.md,
  },
  button: {
    paddingVertical: Spacing.md,
  },
  secondaryButton: {
    paddingVertical: Spacing.md,
    borderColor: Colors.primary,
  },
  buttonLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
});
