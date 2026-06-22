/**
 * Register Masjid Screen
 */

import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { TextInput, Button, Text, ActivityIndicator } from 'react-native-paper';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { api } from '../../services/api';
import { useAuthStore } from '../../stores/authStore';
import { Colors, Spacing } from '../../constants';

export default function RegisterMasjidScreen() {
  const router = useRouter();
  const { firebaseUser } = useAuthStore();

  const [name, setName] = useState('');
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');
  const [area, setArea] = useState('');
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [coordinates, setCoordinates] = useState({ lat: 0, lng: 0 });

  const handleUseLocation = async () => {
    try {
      setLocating(true);
      setError(null);

      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setError('Location permission required');
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      setCoordinates({
        lat: location.coords.latitude,
        lng: location.coords.longitude,
      });
    } catch (err: any) {
      setError('Failed to get location');
      console.error(err);
    } finally {
      setLocating(false);
    }
  };

  const handleSubmit = async () => {
    if (!name || !country || !city || !area) {
      setError('Please fill in all fields');
      return;
    }

    if (!firebaseUser) {
      setError('Not authenticated');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Check if masjid already exists
      const checkResponse = await api.checkMasjidExists(name, city, country);
      if (checkResponse.data.exists) {
        // Show existing masjid modal
        router.push({
          pathname: '/(register)/qr-success',
          params: {
            existingMasjid: JSON.stringify(checkResponse.data.masjid),
          },
        });
        return;
      }

      // Register new masjid
      const registerResponse = await api.registerMasjid(
        name,
        country,
        city,
        area,
        coordinates,
        firebaseUser.uid
      );

      router.push({
        pathname: '/(register)/qr-success',
        params: {
          masjidId: registerResponse.data.masjidId,
          qrCodeUrl: registerResponse.data.qrCodeUrl,
        },
      });
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  if (!firebaseUser) {
    return (
      <View style={styles.container}>
        <Text>Please sign in first</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text variant="headlineSmall" style={styles.title}>
            Register Your Masjid
          </Text>
          <Text variant="bodyMedium" style={styles.subtitle}>
            Help your community get rolling with QR scans
          </Text>
        </View>

        <View style={styles.form}>
          <Text variant="labelMedium" style={styles.label}>
            Masjid Name *
          </Text>
          <TextInput
            mode="outlined"
            placeholder="e.g., Al-Noor Mosque"
            value={name}
            onChangeText={setName}
            disabled={loading}
            style={styles.input}
          />

          <Text variant="labelMedium" style={styles.label}>
            Country *
          </Text>
          <TextInput
            mode="outlined"
            placeholder="e.g., United States"
            value={country}
            onChangeText={setCountry}
            disabled={loading}
            style={styles.input}
          />

          <Text variant="labelMedium" style={styles.label}>
            City *
          </Text>
          <TextInput
            mode="outlined"
            placeholder="e.g., New York"
            value={city}
            onChangeText={setCity}
            disabled={loading}
            style={styles.input}
          />

          <Text variant="labelMedium" style={styles.label}>
            Area / Neighborhood *
          </Text>
          <TextInput
            mode="outlined"
            placeholder="e.g., Manhattan"
            value={area}
            onChangeText={setArea}
            disabled={loading}
            style={styles.input}
          />

          <Button
            mode="outlined"
            onPress={handleUseLocation}
            disabled={loading || locating}
            loading={locating}
            icon="map-marker"
            style={styles.locationButton}
          >
            📍 Use My Current Location
          </Button>

          {coordinates.lat !== 0 && (
            <Text variant="bodySmall" style={styles.coordinatesText}>
              ✓ Location set: {coordinates.lat.toFixed(3)}, {coordinates.lng.toFixed(3)}
            </Text>
          )}

          {error && <Text style={styles.errorText}>{error}</Text>}
        </View>

        <View style={styles.footer}>
          <Button
            mode="contained"
            onPress={handleSubmit}
            disabled={loading || !name || !country || !city || !area}
            loading={loading}
            style={styles.submitButton}
            labelStyle={styles.buttonLabel}
          >
            {loading ? 'Registering...' : 'Register Masjid →'}
          </Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingBottom: 100,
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
  form: {
    padding: Spacing.lg,
  },
  label: {
    color: Colors.textPrimary,
    fontWeight: '600',
    marginBottom: Spacing.sm,
    marginTop: Spacing.md,
  },
  input: {
    backgroundColor: Colors.surface,
    marginBottom: Spacing.sm,
  },
  locationButton: {
    marginTop: Spacing.lg,
    marginBottom: Spacing.md,
    borderColor: Colors.primary,
  },
  coordinatesText: {
    color: Colors.success,
    marginBottom: Spacing.lg,
  },
  errorText: {
    color: Colors.error,
    fontSize: 12,
    marginBottom: Spacing.md,
  },
  footer: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  submitButton: {
    paddingVertical: Spacing.md,
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
});
