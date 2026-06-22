/**
 * QR Scanner Screen
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  SafeAreaView,
  Dimensions,
  Pressable,
} from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { Camera } from 'expo-camera';
import { api } from '../../services/api';
import { useAuthStore } from '../../stores/authStore';
import { ScanResultModal } from '../../components';
import { Colors, Spacing } from '../../constants';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function ScanScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [permission, requestPermission] = Camera.useCameraPermissions();

  const [scanned, setScanned] = useState(false);
  const [scanResult, setScanResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [resultVisible, setResultVisible] = useState(false);

  useEffect(() => {
    if (!permission?.granted) {
      requestPermission();
    }
  }, []);

  const handleBarCodeScanned = async ({ data }: { data: string }) => {
    if (scanned || loading) return;

    setScanned(true);
    setLoading(true);

    try {
      // Parse QR data
      const qrData = JSON.parse(data);
      const { masjidId } = qrData;

      if (!user) {
        setScanResult({
          success: false,
          message: 'Not authenticated',
          errorCode: 'AUTH_REQUIRED',
        });
        setResultVisible(true);
        return;
      }

      // Call scan endpoint
      const response = await api.scanSalah(
        user.uid,
        user.masjidId,
        new Date().toISOString(),
        0,
        0
      );

      setScanResult(response.data);
      setResultVisible(true);

      // Refetch user stats
      setTimeout(() => {
        router.replace('/(app)/dashboard');
      }, 3000);
    } catch (error: any) {
      setScanResult({
        success: false,
        message: error.response?.data?.detail || 'Scan failed',
        errorCode: 'INVALID_QR',
      });
      setResultVisible(true);
    } finally {
      setLoading(false);
    }
  };

  const handleDismissResult = () => {
    setResultVisible(false);
    setScanned(false);
  };

  if (!permission?.granted) {
    return (
      <SafeAreaView style={styles.container}>
        <Text>Camera permission required</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Camera
        onBarCodeScanned={scanned ? undefined : handleBarCodeScanned}
        style={styles.camera}
      >
        {/* Scanning Frame */}
        <View style={styles.frameContainer}>
          <View style={styles.frame}>
            <Corner style={styles.cornerTopLeft} />
            <Corner style={styles.cornerTopRight} />
            <Corner style={styles.cornerBottomLeft} />
            <Corner style={styles.cornerBottomRight} />
          </View>
        </View>

        {/* Info Bar */}
        <View style={styles.infoBar}>
          <Text style={styles.infoText}>🕌 {user?.masjidName}</Text>
          <Text style={styles.infoText}>🕐 Next: Asr at 4:10 PM</Text>
          <Text style={styles.infoText}>Scan window: 3:40 PM – 4:40 PM</Text>
        </View>
      </Camera>

      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={Colors.accent} />
        </View>
      )}

      <ScanResultModal
        visible={resultVisible}
        result={scanResult?.success ? 'success' : 'error'}
        salatName={scanResult?.salatName}
        message={scanResult?.message}
        weekCount={scanResult?.weekCount}
        rank={scanResult?.currentRank}
        onDismiss={handleDismissResult}
      />
    </SafeAreaView>
  );
}

const Corner = ({ style }: { style: any }) => (
  <View style={[styles.corner, style]} />
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.textPrimary,
  },
  camera: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  frameContainer: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  frame: {
    width: 250,
    height: 250,
    borderColor: Colors.accent,
  },
  corner: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderColor: Colors.accent,
  },
  cornerTopLeft: {
    top: 0,
    left: 0,
    borderTopWidth: 3,
    borderLeftWidth: 3,
  },
  cornerTopRight: {
    top: 0,
    right: 0,
    borderTopWidth: 3,
    borderRightWidth: 3,
  },
  cornerBottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
  },
  cornerBottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 3,
    borderRightWidth: 3,
  },
  infoBar: {
    position: 'absolute',
    bottom: 20,
    left: Spacing.lg,
    right: Spacing.lg,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 12,
    padding: Spacing.lg,
  },
  infoText: {
    color: Colors.surface,
    fontSize: 14,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
