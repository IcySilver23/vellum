import { useMutation, useQuery } from 'convex/react';
import { router, useLocalSearchParams } from 'expo-router';
import { Mail, Send } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { DetailHeader } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { Avatar } from '@/components/social/Avatar';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { api, type Id } from '@/features/social/convexApi';
import { AuthGate } from '@/features/social/AuthGate';
import { timeAgo } from '@/features/social/time';
import {
  errorMessage,
  looksLikeId,
  MESSAGE_MAX,
  validateMessage,
} from '@/features/social/validation';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

export default function ConversationScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const rawId = Array.isArray(params.id) ? params.id[0] : params.id;

  return (
    <Screen padBottom>
      <DetailHeader title="Message" />
      <AuthGate message="Sign in to open this conversation.">
        {rawId && looksLikeId(rawId) ? (
          <Conversation conversationId={rawId} />
        ) : (
          <EmptyState
            icon={Mail}
            title="Conversation not found"
            message="This link does not name a conversation."
            actionLabel="Back to messages"
            onAction={() => router.replace('/messages')}
          />
        )}
      </AuthGate>
    </Screen>
  );
}

function Conversation({ conversationId }: { conversationId: string }) {
  const { colors } = useTheme();
  const id = conversationId as Id<'conversations'>;
  const data = useQuery(api.social.conversation, { conversationId: id });
  const sendMessage = useMutation(api.social.sendMessage);
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  if (data === undefined) {
    return (
      <Text accessibilityLiveRegion="polite" style={[typography.meta, { color: colors.textMuted }]}>
        Loading conversation…
      </Text>
    );
  }
  if (data === null) {
    return (
      <EmptyState
        icon={Mail}
        title="Conversation not found"
        message="This chat does not exist, is not yours, or is hidden because of a block."
        actionLabel="Back to messages"
        onAction={() => router.replace('/messages')}
      />
    );
  }

  const send = async () => {
    if (sending) return;
    const problem = validateMessage(body);
    if (problem) {
      setError(problem);
      return;
    }
    setSending(true);
    setError(null);
    try {
      await sendMessage({ conversationId: data._id as Id<'conversations'>, body });
      setBody('');
    } catch (caught) {
      setError(errorMessage(caught, 'Could not send the message. Try again.'));
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${data.other.displayName}'s profile`}
        onPress={() => router.push(`/u/${encodeURIComponent(data.other.handle)}`)}
        style={({ pressed }) => [styles.chatHeader, { opacity: pressed ? 0.75 : 1 }]}
      >
        <Avatar profile={data.other} size={44} />
        <View style={styles.chatHeaderText}>
          <Text numberOfLines={1} style={[typography.bodyStrong, { color: colors.text }]}>
            {data.other.displayName}
          </Text>
          <Text numberOfLines={1} style={[typography.meta, { color: colors.textMuted }]}>
            @{data.other.handle} · View profile
          </Text>
        </View>
      </Pressable>

      <View style={styles.messages}>
        {data.messages.length === 0 ? (
          <Text style={[typography.meta, styles.emptyText, { color: colors.textMuted }]}>
            No messages yet. Say hello!
          </Text>
        ) : (
          data.messages.map((message) => (
            <View
              key={message._id}
              style={[styles.bubbleRow, message.isMine ? styles.bubbleRowMine : null]}
            >
              <View
                style={[
                  styles.bubble,
                  {
                    backgroundColor: message.isMine ? colors.primaryAction : colors.surface,
                    borderColor: message.isMine ? colors.primaryAction : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.body,
                    { color: message.isMine ? colors.onPrimary : colors.text },
                  ]}
                >
                  {message.body}
                </Text>
              </View>
              <Text style={[typography.meta, { color: colors.textMuted }]}>
                {timeAgo(message.createdAt)}
              </Text>
            </View>
          ))
        )}
      </View>

      <View style={styles.composer}>
        <TextInput
          testID="message-input"
          value={body}
          onChangeText={(text) => {
            setBody(text);
            setError(null);
          }}
          placeholder="Write a message…"
          placeholderTextColor={colors.textMuted}
          multiline
          maxLength={MESSAGE_MAX}
          editable={!sending}
          accessibilityLabel="Write a message"
          style={[
            typography.body,
            styles.input,
            { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        />
        <Button
          label={sending ? 'Sending…' : 'Send'}
          icon={Send}
          disabled={sending || body.trim().length === 0}
          onPress={() => void send()}
          testID="message-send"
        />
      </View>

      {error ? (
        <Text
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
          testID="message-error"
          style={[typography.meta, { color: colors.error }]}
        >
          {error}
        </Text>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  chatHeaderText: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  messages: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  emptyText: {
    textAlign: 'center',
    paddingVertical: spacing.lg,
  },
  bubbleRow: {
    alignItems: 'flex-start',
    gap: 2,
  },
  bubbleRowMine: {
    alignItems: 'flex-end',
  },
  bubble: {
    maxWidth: '85%',
    borderWidth: 1,
    borderRadius: radius.panel,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  composer: {
    gap: spacing.xs,
  },
  input: {
    minHeight: 72,
    borderWidth: 1,
    borderRadius: radius.panel,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
});
