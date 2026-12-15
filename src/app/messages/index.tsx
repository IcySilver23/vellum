import { useQuery } from 'convex/react';
import { router } from 'expo-router';
import { Mail, UserPlus } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DetailHeader } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { Avatar } from '@/components/social/Avatar';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Panel } from '@/components/ui/Panel';
import { api } from '@/features/social/convexApi';
import { AuthGate } from '@/features/social/AuthGate';
import { timeAgo } from '@/features/social/time';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing, typography } from '@/theme/tokens';

export default function MessagesScreen() {
  return (
    <Screen padBottom>
      <DetailHeader title="Messages" subtitle="Private chats with collectors" />
      <AuthGate message="Sign in to see your messages.">
        <ConversationList />
      </AuthGate>
    </Screen>
  );
}

function ConversationList() {
  const { colors } = useTheme();
  const conversations = useQuery(api.social.conversations, {});

  if (conversations === undefined) {
    return (
      <Text accessibilityLiveRegion="polite" style={[typography.meta, { color: colors.textMuted }]}>
        Loading conversations…
      </Text>
    );
  }

  if (conversations.length === 0) {
    return (
      <EmptyState
        icon={Mail}
        title="No messages yet"
        message="Open a collector's profile and tap Message to start a private chat."
        actionLabel="Find people"
        onAction={() => router.push('/people')}
      />
    );
  }

  return (
    <>
      <Button
        label="Find people"
        icon={UserPlus}
        variant="secondary"
        onPress={() => router.push('/people')}
      />
      <View style={styles.list}>
        {conversations.map((conversation) => {
          const { lastMessage } = conversation;
          const preview = `${lastMessage.isMine ? 'You: ' : ''}${lastMessage.body}`;
          return (
            <Pressable
              key={conversation._id}
              accessibilityRole="button"
              accessibilityLabel={`Open chat with ${conversation.other.displayName}`}
              onPress={() => router.push(`/messages/${conversation._id}`)}
              style={({ pressed }) => [{ opacity: pressed ? 0.8 : 1 }]}
            >
              <Panel style={styles.row}>
                <Avatar profile={conversation.other} size={44} />
                <View style={styles.rowText}>
                  <View style={styles.rowTop}>
                    <Text
                      numberOfLines={1}
                      style={[typography.bodyStrong, styles.name, { color: colors.text }]}
                    >
                      {conversation.other.displayName}
                    </Text>
                    <Text style={[typography.meta, { color: colors.textMuted }]}>
                      {timeAgo(conversation.lastMessageAt)}
                    </Text>
                  </View>
                  <Text
                    numberOfLines={1}
                    style={[typography.meta, { color: colors.textMuted }]}
                  >
                    @{conversation.other.handle}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[typography.meta, { color: colors.textMuted }]}
                  >
                    {preview}
                  </Text>
                </View>
              </Panel>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  name: {
    flex: 1,
    minWidth: 0,
  },
});
