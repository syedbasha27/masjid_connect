/**
 * Voice Note Player Component
 */

import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { Colors, Spacing } from '../constants';

interface VoiceNotePlayerProps {
  uri: string;
  duration?: number;
  senderName?: string;
}

const VoiceNotePlayer: React.FC<VoiceNotePlayerProps> = ({
  uri,
  duration = 0,
  senderName = 'Voice Note',
}) => {
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentPosition, setCurrentPosition] = useState(0);

  useEffect(() => {
    return () => {
      if (sound) {
        sound.unloadAsync();
      }
    };
  }, [sound]);

  const loadAndPlaySound = async () => {
    try {
      if (isPlaying && sound) {
        await sound.pauseAsync();
        setIsPlaying(false);
        return;
      }

      if (!sound) {
        const { sound: newSound } = await Audio.Sound.createAsync(
          { uri },
          { shouldPlay: true }
        );
        setSound(newSound);
        setIsPlaying(true);

        newSound.setOnPlaybackStatusUpdate((status) => {
          if (status.isLoaded) {
            setCurrentPosition(status.positionMillis || 0);
            if (status.didJustFinish) {
              setIsPlaying(false);
              setCurrentPosition(0);
            }
          }
        });
      } else {
        await sound.playAsync();
        setIsPlaying(true);
      }
    } catch (error) {
      console.error('Error playing sound:', error);
    }
  };

  const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <View style={styles.container}>
      <Pressable style={styles.player} onPress={loadAndPlaySound}>
        <MaterialCommunityIcons
          name={isPlaying ? 'pause-circle' : 'play-circle'}
          size={32}
          color={Colors.primary}
        />
        <View style={styles.progressContainer}>
          <View
            style={[
              styles.progressBar,
              {
                width: `${duration > 0 ? (currentPosition / (duration * 1000)) * 100 : 0}%`,
              },
            ]}
          />
        </View>
      </Pressable>
      <View style={styles.timeInfo}>
        <Text variant="bodySmall" style={styles.timeText}>
          {formatTime(currentPosition)} / {duration}s
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: Spacing.md,
  },
  player: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: 12,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  progressContainer: {
    flex: 1,
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: 2,
    marginHorizontal: Spacing.md,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: Colors.primary,
  },
  timeInfo: {
    paddingLeft: Spacing.lg,
  },
  timeText: {
    color: Colors.textSecondary,
  },
});

export default VoiceNotePlayer;
