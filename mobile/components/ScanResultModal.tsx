/**
 * ScanResultModal Component
 * Shows result after QR scan
 */

import React, { useEffect } from 'react';
import { Modal, View, StyleSheet, Animated } from 'react-native';
import { Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Spacing } from '../constants';

interface ScanResultModalProps {
  visible: boolean;
  result: 'success' | 'error';
  salatName?: string;
  message?: string;
  errorCode?: string;
  weekCount?: number;
  rank?: number;
  onDismiss: () => void;
}

const ScanResultModal: React.FC<ScanResultModalProps> = ({
  visible,
  result,
  salatName = '',
  message = '',
  errorCode = '',
  weekCount = 0,
  rank = 0,
  onDismiss,
}) => {
  const scale = new Animated.Value(0);

  useEffect(() => {
    if (visible) {
      Animated.sequence([
        Animated.spring(scale, {
          toValue: 1,
          useNativeDriver: true,
          speed: 12,
        }),
      ]).start();

      // Auto dismiss after 3 seconds
      const timer = setTimeout(onDismiss, 3000);
      return () => clearTimeout(timer);
    }
  }, [visible]);

  const isSuccess = result === 'success';
  const backgroundColor = isSuccess ? Colors.success : Colors.error;
  const icon = isSuccess ? 'check-circle' : 'alert-circle';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onDismiss}
    >
      <View style={styles.container}>
        <Animated.View
          style={[
            styles.modal,
            {
              backgroundColor,
              transform: [{ scale }],
            },
          ]}
        >
          <MaterialCommunityIcons
            name={icon as any}
            size={64}
            color={Colors.surface}
            style={styles.icon}
          />

          {isSuccess ? (
            <>
              <Text variant="headlineSmall" style={styles.title}>
                {salatName} Marked!
              </Text>
              <Text variant="bodyLarge" style={styles.subtitle}>
                Week count: {weekCount}
              </Text>
              <Text variant="bodyLarge" style={styles.subtitle}>
                Rank: #{rank}
              </Text>
            </>
          ) : (
            <>
              <Text variant="headlineSmall" style={styles.title}>
                {message || 'Scan Failed'}
              </Text>
              <Text variant="bodyMedium" style={styles.errorCode}>
                {errorCode}
              </Text>
            </>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modal: {
    width: 280,
    padding: Spacing.xl,
    borderRadius: 24,
    alignItems: 'center',
  },
  icon: {
    marginBottom: Spacing.lg,
  },
  title: {
    color: Colors.surface,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  subtitle: {
    color: Colors.surface,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  errorCode: {
    color: Colors.surface,
    textAlign: 'center',
    marginTop: Spacing.md,
  },
});

export default ScanResultModal;
