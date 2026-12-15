import { useMutation, useQuery } from 'convex/react';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, Mail, Pencil, UserPlus, UserRound } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { DetailHeader } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { Avatar } from '@/components/social/Avatar';
import { InlineConfirm } from '@/components/social/InlineConfirm';
import { PostCard } from '@/components/social/PostCard';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Panel, Stat } from '@/components/ui/Panel';
import { api, type Id } from '@/features/social/convexApi';
import { AuthGate } from '@/features/social/AuthGate';
import { useToast } from '@/features/feedback/ToastProvider';
import type { FeedPost, ProfileView } from '@/features/social/types';
import { errorMessage } from '@/features/social/validation';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing, typography } from '@/theme/tokens';

export default function ProfileRoute() {
  const params = useLocalSearchParams<{ handle: string }>();
  const raw = Array.isArray(params.handle) ? params.handle[0] : params.handle;
  const handle = decodeHandle(raw);

  return (
    <Screen padBottom>
      <DetailHeader title="Profile" subtitle={handle ? `@${handle}` : undefined} />
      <AuthGate message="Sign in to see collector profiles.">
        {handle ? (
          <ProfileContent handle={handle} />
        ) : (
          <EmptyState
            icon={UserRound}
            title="Collector not found"
            message="This link does not name a collector."
            actionLabel="Back to feed"
            onAction={() => router.replace('/social')}
          />
        )}
      </AuthGate>
    </Screen>
  );
}

function decodeHandle(value: string | undefined): string {
  if (!value) return '';
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function ProfileContent({ handle }: { handle: string }) {
  const { colors } = useTheme();
  const { showToast } = useToast();
  const view = useQuery(api.users.viewProfile, { handle });
  const userId = view?.profile.userId;
  const posts = useQuery(
    api.social.userPosts,
    userId ? { userId: userId as Id<'users'> } : 'skip',
  );
  const followUser = useMutation(api.users.follow);
  const unfollowUser = useMutation(api.users.unfollow);
  const blockUser = useMutation(api.users.blockUser);
  const unblockUser = useMutation(api.users.unblockUser);
  const openConversation = useMutation(api.social.openConversation);
  const toggleLike = useMutation(api.social.toggleLike);
  const deletePost = useMutation(api.social.deletePost);
  const [busy, setBusy] = useState(false);
  const [confirmBlock, setConfirmBlock] = useState(false);

  if (view === undefined) {
    return (
      <Text accessibilityLiveRegion="polite" style={[typography.meta, { color: colors.textMuted }]}>
        Loading profile…
      </Text>
    );
  }
  if (view === null) {
    return (
      <EmptyState
        icon={UserRound}
        title="Collector not found"
        message={`No collector has the username @${handle}.`}
        actionLabel="Find people"
        onAction={() => router.replace('/people')}
      />
    );
  }

  const toggleFollow = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (view.isFollowing) {
        await unfollowUser({ userId: view.profile.userId as Id<'users'> });
      } else {
        await followUser({ userId: view.profile.userId as Id<'users'> });
      }
    } catch (error) {
      showToast({ message: errorMessage(error, 'Could not update the follow. Try again.') });
    } finally {
      setBusy(false);
    }
  };

  const openChat = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const id = await openConversation({ userId: view.profile.userId as Id<'users'> });
      router.push(`/messages/${id}`);
    } catch (error) {
      showToast({ message: errorMessage(error, 'Could not open the conversation. Try again.') });
    } finally {
      setBusy(false);
    }
  };

  const block = async () => {
    setConfirmBlock(false);
    if (busy) return;
    setBusy(true);
    try {
      await blockUser({ userId: view.profile.userId as Id<'users'> });
      showToast({ message: `Blocked @${view.profile.handle}` });
    } catch (error) {
      showToast({ message: errorMessage(error, 'Could not block this collector. Try again.') });
    } finally {
      setBusy(false);
    }
  };

  const unblock = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await unblockUser({ userId: view.profile.userId as Id<'users'> });
      showToast({ message: `Unblocked @${view.profile.handle}` });
    } catch (error) {
      showToast({ message: errorMessage(error, 'Could not unblock this collector. Try again.') });
    } finally {
      setBusy(false);
    }
  };

  const like = async (post: FeedPost) => {
    try {
      await toggleLike({ postId: post._id as Id<'posts'> });
    } catch (error) {
      showToast({ message: errorMessage(error, 'Could not update the like. Try again.') });
    }
  };

  const remove = async (post: FeedPost) => {
    try {
      await deletePost({ postId: post._id as Id<'posts'> });
      showToast({ message: 'Post deleted' });
    } catch (error) {
      showToast({ message: errorMessage(error, 'Could not delete the post. Try again.') });
    }
  };

  return (
    <>
      <ProfileHeader
        view={view}
        busy={busy}
        confirmBlock={confirmBlock}
        onEdit={() => router.push('/profile/edit')}
        onToggleFollow={() => void toggleFollow()}
        onMessage={() => void openChat()}
        onAskBlock={() => setConfirmBlock(true)}
        onCancelBlock={() => setConfirmBlock(false)}
        onBlock={() => void block()}
        onUnblock={() => void unblock()}
      />

      {view.isBlocked || view.isBlockedBy ? (
        <Panel tone="muted" style={styles.hiddenPanel}>
          <Text style={[typography.meta, { color: colors.textMuted }]}>
            {view.isBlocked
              ? 'You blocked this collector. Their posts are hidden and neither of you can message or follow the other.'
              : 'This collector blocked you. Their posts are hidden and you cannot message or follow them.'}
          </Text>
        </Panel>
      ) : (
        <View style={styles.postsSection}>
          <Text accessibilityRole="header" style={[typography.section, { color: colors.text }]}>
            Posts
          </Text>
          {posts === undefined ? (
            <Text style={[typography.meta, { color: colors.textMuted }]}>Loading posts…</Text>
          ) : posts.length === 0 ? (
            <Text style={[typography.meta, { color: colors.textMuted }]}>
              {view.isMe
                ? 'You have not posted yet. Share a photo or a thought from the Social tab.'
                : 'No posts yet.'}
            </Text>
          ) : (
            <View style={styles.postList}>
              {posts.map((post) => (
                <PostCard
                  key={post._id}
                  post={post}
                  onOpen={() => router.push(`/post/${post._id}`)}
                  onToggleLike={() => void like(post)}
                  onDelete={post.isMine ? () => void remove(post) : undefined}
                />
              ))}
            </View>
          )}
        </View>
      )}
    </>
  );
}

function ProfileHeader({
  view,
  busy,
  confirmBlock,
  onEdit,
  onToggleFollow,
  onMessage,
  onAskBlock,
  onCancelBlock,
  onBlock,
  onUnblock,
}: {
  view: ProfileView;
  busy: boolean;
  confirmBlock: boolean;
  onEdit(): void;
  onToggleFollow(): void;
  onMessage(): void;
  onAskBlock(): void;
  onCancelBlock(): void;
  onBlock(): void;
  onUnblock(): void;
}) {
  const { colors } = useTheme();
  const { profile } = view;
  return (
    <Panel style={styles.profilePanel}>
      <View style={styles.identity}>
        <Avatar profile={profile} size={84} />
        <View style={styles.identityText}>
          <Text accessibilityRole="header" style={[typography.section, { color: colors.text }]}>
            {profile.displayName}
          </Text>
          <Text style={[typography.meta, { color: colors.textMuted }]}>@{profile.handle}</Text>
          {view.followsYou && !view.isMe ? (
            <Text style={[typography.meta, { color: colors.textMuted }]}>Follows you</Text>
          ) : null}
        </View>
      </View>

      {profile.bio.length > 0 ? (
        <Text style={[typography.body, { color: colors.text }]}>{profile.bio}</Text>
      ) : (
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          {view.isMe ? 'Add a bio in Edit profile.' : 'No bio yet.'}
        </Text>
      )}

      <View style={styles.stats}>
        <Stat label="Posts" value={view.postCount} />
        <Stat label="Followers" value={view.followerCount} />
        <Stat label="Following" value={view.followingCount} />
      </View>

      {view.isMe ? (
        <Button
          label="Edit profile"
          icon={Pencil}
          variant="secondary"
          onPress={onEdit}
          testID="edit-profile"
        />
      ) : view.isBlockedBy ? null : view.isBlocked ? (
        <Button
          label="Unblock"
          variant="secondary"
          disabled={busy}
          onPress={onUnblock}
          testID="unblock-user"
        />
      ) : (
        <>
          <View style={styles.actionRow}>
            <View style={styles.actionCell}>
              <Button
                label={view.isFollowing ? 'Following' : 'Follow'}
                icon={view.isFollowing ? Check : UserPlus}
                variant={view.isFollowing ? 'secondary' : 'primary'}
                disabled={busy}
                onPress={onToggleFollow}
                testID="toggle-follow"
                accessibilityHint={
                  view.isFollowing
                    ? `Stops following ${profile.displayName}`
                    : `Follows ${profile.displayName}`
                }
              />
            </View>
            <View style={styles.actionCell}>
              <Button
                label="Message"
                icon={Mail}
                variant="secondary"
                disabled={busy}
                onPress={onMessage}
                testID="message-user"
              />
            </View>
          </View>
          {confirmBlock ? (
            <InlineConfirm
              testID="block-user-confirm"
              message={`Block @${profile.handle}? Their posts and messages are hidden from you, and neither of you can follow or message the other.`}
              confirmLabel="Block"
              onCancel={onCancelBlock}
              onConfirm={onBlock}
            />
          ) : (
            <Button
              label={`Block @${profile.handle}`}
              variant="ghost"
              onPress={onAskBlock}
              testID="ask-block"
            />
          )}
        </>
      )}
    </Panel>
  );
}

const styles = StyleSheet.create({
  profilePanel: {
    gap: spacing.sm,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  identityText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  actionCell: {
    flex: 1,
  },
  hiddenPanel: {
    marginTop: spacing.md,
  },
  postsSection: {
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  postList: {
    gap: spacing.sm,
  },
});
