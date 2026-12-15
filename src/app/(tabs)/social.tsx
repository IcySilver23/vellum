import { useConvexAuth, useMutation, useQuery } from 'convex/react';
import { router } from 'expo-router';
import {
  Heart,
  ImagePlus,
  LogIn,
  Mail,
  UserPlus,
  UserRound,
  Users,
} from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PageHeader } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { Avatar } from '@/components/social/Avatar';
import { PostCard } from '@/components/social/PostCard';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { Panel } from '@/components/ui/Panel';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { api, type Id } from '@/features/social/convexApi';
import { useToast } from '@/features/feedback/ToastProvider';
import type { FeedPost, FeedScope, PublicProfile } from '@/features/social/types';
import { errorMessage } from '@/features/social/validation';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

const scopeOptions: readonly { value: FeedScope; label: string }[] = [
  { value: 'all', label: 'Everyone' },
  { value: 'following', label: 'Following' },
];

const features = [
  { icon: ImagePlus, text: 'Post a photo or a short text.' },
  { icon: Heart, text: 'Like posts and join the comments.' },
  { icon: UserRound, text: 'Make your profile yours with a photo, name and bio.' },
  { icon: Users, text: 'Follow collectors and see their posts in one feed.' },
  { icon: Mail, text: 'Send private messages to other collectors.' },
];

function HeaderActions({ profile }: { profile: PublicProfile }) {
  return (
    <View style={styles.headerActions}>
      <IconButton
        icon={Mail}
        label="Messages"
        onPress={() => router.push('/messages')}
        testID="open-messages"
      />
      <IconButton
        icon={Users}
        label="Find people"
        onPress={() => router.push('/people')}
        testID="open-people"
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Your profile"
        hitSlop={4}
        onPress={() => router.push(`/u/${encodeURIComponent(profile.handle)}`)}
        style={({ pressed }) => [{ opacity: pressed ? 0.75 : 1 }]}
      >
        <Avatar profile={profile} size={44} />
      </Pressable>
    </View>
  );
}

function SignedOutSocial() {
  const { colors } = useTheme();
  return (
    <>
      <PageHeader
        title="Social"
        subtitle="Share cards, photos and thoughts with other collectors"
      />
      <Panel style={styles.joinPanel}>
        <Text style={[typography.section, { color: colors.text }]}>Join the community</Text>
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          Create a free account to post photos, comment, follow collectors and send private
          messages. Your collection stays on this device.
        </Text>
        <Button
          label="Create account"
          icon={UserPlus}
          onPress={() => router.push('/sign-up')}
          testID="social-sign-up"
        />
        <Button
          label="Log in"
          icon={LogIn}
          variant="secondary"
          onPress={() => router.push('/sign-in')}
          testID="social-sign-in"
        />
      </Panel>

      <View style={styles.featureList}>
        <Text style={[typography.section, { color: colors.text }]}>What you can do</Text>
        {features.map((feature) => (
          <View key={feature.text} style={styles.feature}>
            <View
              style={[
                styles.featureIcon,
                { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
              ]}
            >
              <feature.icon size={17} color={colors.primaryDecorative} strokeWidth={2} />
            </View>
            <Text style={[typography.body, styles.featureText, { color: colors.text }]}>
              {feature.text}
            </Text>
          </View>
        ))}
      </View>

      <Panel tone="muted" style={styles.notePanel}>
        <Text style={[typography.metaStrong, { color: colors.text }]}>Visible to members</Text>
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          Your posts, comments and profile show to other signed-in members. Do not share home
          addresses or other private details. You can block a collector from their profile.
        </Text>
      </Panel>
    </>
  );
}

function SignedInSocial() {
  const { colors } = useTheme();
  const profile = useQuery(api.users.current);
  return (
    <>
      <PageHeader
        title="Social"
        subtitle="Posts from collectors"
        right={profile ? <HeaderActions profile={profile} /> : undefined}
      />
      {profile === null ? (
        <Panel tone="muted">
          <Text accessibilityLiveRegion="polite" style={[typography.meta, { color: colors.textMuted }]}>
            Setting up your profile…
          </Text>
        </Panel>
      ) : (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Write a post"
            testID="open-composer"
            onPress={() => router.push('/compose')}
            style={({ pressed }) => [
              styles.composer,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            {profile ? <Avatar profile={profile} size={36} /> : null}
            <Text style={[typography.body, styles.composerText, { color: colors.textMuted }]}>
              Share a photo or say something…
            </Text>
            <ImagePlus size={20} color={colors.primaryDecorative} strokeWidth={2} />
          </Pressable>
          <Feed />
        </>
      )}
    </>
  );
}

function Feed() {
  const { colors } = useTheme();
  const { showToast } = useToast();
  const [scope, setScope] = useState<FeedScope>('all');
  const posts = useQuery(api.social.feed, { scope });
  const toggleLike = useMutation(api.social.toggleLike);
  const deletePost = useMutation(api.social.deletePost);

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
    <View style={styles.feedWrap}>
      <SegmentedControl<FeedScope>
        options={scopeOptions}
        value={scope}
        onChange={setScope}
        label="Feed"
        testID="feed-scope"
      />

      {posts === undefined ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[typography.meta, { color: colors.textMuted }]}
        >
          Loading posts…
        </Text>
      ) : posts.length === 0 ? (
        scope === 'all' ? (
          <EmptyState
            icon={ImagePlus}
            title="No posts yet"
            message="Share the first photo or thought with the community."
            actionLabel="Write a post"
            onAction={() => router.push('/compose')}
          />
        ) : (
          <EmptyState
            icon={Users}
            title="Your following feed is empty"
            message="Follow collectors to see their posts here."
            actionLabel="Find people"
            onAction={() => router.push('/people')}
          />
        )
      ) : (
        <View style={styles.feed}>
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
  );
}

export default function SocialScreen() {
  const { colors } = useTheme();
  const { isLoading, isAuthenticated } = useConvexAuth();

  return (
    <Screen>
      {isLoading ? (
        <>
          <PageHeader title="Social" />
          <Panel tone="muted">
            <Text
              accessibilityLiveRegion="polite"
              style={[typography.meta, { color: colors.textMuted }]}
            >
              Checking your session…
            </Text>
          </Panel>
        </>
      ) : isAuthenticated ? (
        <SignedInSocial />
      ) : (
        <SignedOutSocial />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  joinPanel: {
    gap: spacing.sm,
  },
  featureList: {
    gap: spacing.sm,
    marginTop: spacing.xl,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  featureIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.button,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: {
    flex: 1,
  },
  notePanel: {
    gap: spacing.xxs,
    marginTop: spacing.xl,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.panel,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    minHeight: 56,
    marginBottom: spacing.md,
  },
  composerText: {
    flex: 1,
    minWidth: 0,
  },
  feedWrap: {
    gap: spacing.sm,
  },
  feed: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
});
