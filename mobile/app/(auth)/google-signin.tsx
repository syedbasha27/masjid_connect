/**
 * Google Sign In Screen (Step 2)
 */

import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Button, Text, ActivityIndicator } from 'react-native-paper';
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
  signInWithCredential,
  GoogleAuthProvider,
  signInWithPopup,
} from 'firebase/auth';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { auth } from '../../services/firebase';
import { useAuthStore } from '../../stores/authStore';
import { Colors, Spacing } from '../../constants';

const useDemoMode = (process.env.EXPO_PUBLIC_DEMO_MODE ?? 'true').toLowerCase() !== 'false';

WebBrowser.maybeCompleteAuthSession();

export default function GoogleSignInScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { setFirebaseUser } = useAuthStore();
  const [loading, setLoading] = useState(false);
  
  // Google Sign In setup
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId: useDemoMode ? 'demo-client-id' : process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    redirectUri: useDemoMode ? 'https://example.com' : process.env.EXPO_PUBLIC_GOOGLE_REDIRECT_URL,
  });

  React.useEffect(() => {
    if (response?.type === 'success') {
      handleGoogleSignIn(response);
    }
  }, [response]);

  const handleGoogleSignIn = async (response: any) => {
    try {
      setLoading(true);

      if (useDemoMode) {
        setFirebaseUser({ uid: 'demo-user-1' } as any);

        router.push({
          pathname: '/(auth)/complete-profile',
          params: {
            masjidId: params.masjidId as string,
            uid: 'demo-user-1',
            email: 'demo@masjidconnect.local',
            photoUrl: '',
          },
        });
        return;
      }

      const { id_token } = response.params;
      const credential = GoogleAuthProvider.credential(id_token);
      
      const userCredential = await signInWithCredential(auth, credential);
      const user = userCredential.user;

      setFirebaseUser(user);

      // Navigate to complete profile
      router.push({
        pathname: '/(auth)/complete-profile',
        params: {
          masjidId: params.masjidId as string,
          uid: user.uid,
          email: user.email || '',
          photoUrl: user.photoURL || '',
        },
      });
    } catch (error: any) {
      console.error('Sign in error:', error);
      alert('Sign in failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text variant="headlineSmall" style={styles.title}>
          Sign In with Google
        </Text>
        <Text variant="bodyMedium" style={styles.subtitle}>
          Connect with your Google account to get started
        </Text>
      </View>

      <View style={styles.content}>
        <View style={styles.infoCard}>
          <Text variant="bodySmall" style={styles.infoText}>
            Your account information will be used to:
          </Text>
          <Text variant="bodySmall" style={[styles.infoText, styles.bulletPoint]}>
            • Display your name on leaderboards
          </Text>
          <Text variant="bodySmall" style={[styles.infoText, styles.bulletPoint]}>
            • Show your profile picture in the community
          </Text>
          <Text variant="bodySmall" style={[styles.infoText, styles.bulletPoint]}>
            • Send prayer reminders and weekly results
          </Text>
        </View>
      </View>

      <View style={styles.footer}>
        <Button
          mode="contained"
          onPress={() => promptAsync()}
          disabled={!request || loading}
          loading={loading}
          style={styles.googleButton}
          labelStyle={styles.buttonLabel}
          icon="google"
        >
          {loading ? 'Signing in...' : 'Continue with Google'}
        </Button>

        <Text variant="bodySmall" style={styles.privacyText}>
          Your data is secure and never shared with third parties
        </Text>
      </View>
    </View>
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
  infoCard: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: Spacing.lg,
    elevation: 2,
  },
  infoText: {
    color: Colors.textPrimary,
    lineHeight: 22,
  },
  bulletPoint: {
    marginTop: Spacing.sm,
    marginLeft: Spacing.md,
  },
  footer: {
    padding: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  googleButton: {
    paddingVertical: Spacing.md,
    backgroundColor: Colors.primary,
    marginBottom: Spacing.lg,
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
  privacyText: {
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});
