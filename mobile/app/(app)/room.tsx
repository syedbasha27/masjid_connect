/**
 * Masjid Room / Community Chat Screen
 */

import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  SafeAreaView,
  FlatList,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {
  TextInput,
  Button,
  Text,
  Card,
  ActivityIndicator,
} from 'react-native-paper';
import { useRoomMessages } from '../../hooks';
import { useAuthStore } from '../../stores/authStore';
import { VoiceNotePlayer, VoiceNoteRecorder } from '../../components';
import { Colors, Spacing } from '../../constants';

interface Message {
  messageId: string;
  senderId: string;
  senderName: string;
  senderPhoto?: string;
  type: 'text' | 'voice';
  content: string;
  duration?: number;
  timestamp: any;
}

export default function RoomScreen() {
  const { user } = useAuthStore();
  const { messages, loading, sendMessage, sendVoiceMessage } = useRoomMessages(user?.masjidId || null);

  const [messageText, setMessageText] = useState('');
  const [sending, setSending] = useState(false);
  const [showRecorder, setShowRecorder] = useState(false);

  const handleVoiceRecordingComplete = async (uri: string, duration: number) => {
    if (!user) return;
    setSending(true);
    try {
      await sendVoiceMessage(user.uid, uri, duration);
      setShowRecorder(false);
    } catch (error) {
      console.error('Error sending voice message:', error);
    } finally {
      setSending(false);
    }
  };

  const handleSendMessage = async () => {
    if (!messageText.trim() || !user) return;

    setSending(true);
    try {
      await sendMessage(user.uid, messageText);
      setMessageText('');
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setSending(false);
    }
  };

  const renderMessage = ({ item }: { item: Message }) => {
    const isCurrentUser = item.senderId === user?.uid;

    return (
      <View style={[styles.messageRow, isCurrentUser && styles.currentUserRow]}>
        {!isCurrentUser && (
          <View
            style={[
              styles.avatar,
              { backgroundColor: Colors.secondary },
            ]}
          >
            <Text style={styles.avatarText}>
              {item.senderName.charAt(0)}
            </Text>
          </View>
        )}

        <View style={[styles.messageContent, isCurrentUser && styles.currentUserMessage]}>
          {!isCurrentUser && (
            <Text variant="labelSmall" style={styles.senderName}>
              {item.senderName}
            </Text>
          )}

          {item.type === 'text' ? (
            <Text
              variant="bodySmall"
              style={[
                styles.messageText,
                isCurrentUser && styles.currentUserText,
              ]}
            >
              {item.content}
            </Text>
          ) : (
            <VoiceNotePlayer uri={item.content} duration={item.duration} />
          )}

          <Text
            variant="labelSmall"
            style={[
              styles.timestamp,
              isCurrentUser && styles.currentUserTimestamp,
            ]}
          >
            {new Date(item.timestamp).toLocaleTimeString()}
          </Text>
        </View>
      </View>
    );
  };

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <Text>Loading...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text variant="titleMedium" style={styles.headerTitle}>
          💬 {user.masjidName} · {messages.length} messages
        </Text>
      </View>

      {/* Messages List */}
      {loading ? (
        <ActivityIndicator color={Colors.primary} />
      ) : (
        <FlatList
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.messageId}
          contentContainerStyle={styles.messagesList}
          inverted
        />
      )}

      {/* Input Area */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.inputContainer}
      >
        <View style={styles.inputRow}>
          <TextInput
            mode="outlined"
            placeholder="Type a message..."
            value={messageText}
            onChangeText={setMessageText}
            disabled={sending}
            style={styles.input}
            right={
              <TextInput.Icon
                icon="send"
                onPress={handleSendMessage}
                disabled={!messageText.trim() || sending}
              />
            }
          />
        </View>

        <Button
          mode="text"
          icon="microphone"
          onPress={() => setShowRecorder(!showRecorder)}
          disabled={sending}
          style={styles.voiceButton}
          labelStyle={styles.voiceButtonLabel}
        >
          {showRecorder ? 'Cancel Recording' : 'Record Voice Note'}
        </Button>

        {showRecorder && (
          <VoiceNoteRecorder onRecordingComplete={handleVoiceRecordingComplete} />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: {
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  messagesList: {
    padding: Spacing.lg,
  },
  messageRow: {
    flexDirection: 'row',
    marginBottom: Spacing.lg,
    alignItems: 'flex-end',
  },
  currentUserRow: {
    justifyContent: 'flex-end',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.sm,
  },
  avatarText: {
    color: Colors.surface,
    fontWeight: '700',
  },
  messageContent: {
    maxWidth: '80%',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  currentUserMessage: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  senderName: {
    color: Colors.textSecondary,
    fontWeight: '600',
    marginBottom: Spacing.xs,
  },
  messageText: {
    color: Colors.textPrimary,
  },
  currentUserText: {
    color: Colors.surface,
  },
  timestamp: {
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  currentUserTimestamp: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
  inputContainer: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.surface,
    padding: Spacing.lg,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  input: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  voiceButton: {
    alignSelf: 'flex-start',
  },
  voiceButtonLabel: {
    color: Colors.primary,
  },
});
