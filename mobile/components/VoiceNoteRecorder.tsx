/**
 * Voice Note Recorder Component
 */

import React, { useState } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { Colors, Spacing } from '../constants';

interface VoiceNoteRecorderProps {
  onRecordingComplete: (uri: string, duration: number) => void;
  maxDuration?: number;
}

const VoiceNoteRecorder: React.FC<VoiceNoteRecorderProps> = ({
  onRecordingComplete,
  maxDuration = 60,
}) => {
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);

  React.useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRecording) {
      interval = setInterval(() => {
        setRecordingTime((prev) => {
          if (prev >= maxDuration) {
            stopRecording();
            return prev;
          }
          return prev + 1;
        });
      }, 1000);
    } else {
      setRecordingTime(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRecording, maxDuration]);

  const startRecording = async () => {
    try {
      const permission = await Audio.requestPermissionsAsync();
      if (!permission.granted) {
        alert('Microphone permission required');
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const newRecording = new Audio.Recording();
      await newRecording.prepareToRecordAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      await newRecording.startAsync();
      setRecording(newRecording);
      setIsRecording(true);
      setRecordingTime(0);
    } catch (error) {
      console.error('Error starting recording:', error);
    }
  };

  const stopRecording = async () => {
    if (!recording) return;

    try {
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      const { durationMillis } = await recording.getStatusAsync();
      const duration = Math.floor((durationMillis || 0) / 1000);

      setRecording(null);
      setIsRecording(false);

      if (uri && duration > 0) {
        onRecordingComplete(uri, duration);
      }
    } catch (error) {
      console.error('Error stopping recording:', error);
    }
  };

  

  return (
    <View style={styles.container}>
      <Pressable
        onPress={isRecording ? stopRecording : startRecording}
        style={[styles.button, isRecording && styles.recordingButton]}
      >
        {isRecording ? (
          <>
            <MaterialCommunityIcons
              name="stop-circle"
              size={32}
              color={Colors.error}
            />
            <Text style={styles.buttonText}>{recordingTime}s</Text>
          </>
        ) : (
          <MaterialCommunityIcons
            name="microphone"
            size={32}
            color={Colors.primary}
          />
        )}
      </Pressable>
      <Text variant="bodySmall" style={styles.hint}>
        {isRecording ? 'Tap to stop' : 'Tap to record (max 60s)'}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginVertical: Spacing.lg,
  },
  button: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  recordingButton: {
    backgroundColor: Colors.errorLight,
  },
  buttonText: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.error,
  },
  hint: {
    color: Colors.textSecondary,
  },
});

export default VoiceNoteRecorder;
