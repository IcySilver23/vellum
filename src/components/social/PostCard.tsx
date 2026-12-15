import { router } from 'expo-router';
import { Heart, MessageCircle, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/social/Avatar';
import { InlineConfirm } from '@/components/social/InlineConfirm';
import { Panel } from '@/components/ui/Panel';
import { countLabel } from '@/domain/format';
import { timeAgo } from '@/features/social/time';
import type { FeedPost } from '@/features/social/types';
import { useTheme } from '@/theme/ThemeProvider';
import { minTarget, radius, spacing, typography } from '@/theme/tokens';

interface PostCardProps {
  post: FeedPost;
  /** Opens the post detail screen. Leave empty on the detail screen itself. */
  onOpen?(): void;
  onToggleLike?(): void;
  onDelete?(): void;
}

export function PostCard({ post, onOpen, onToggleLike, onDelete }: PostCardProps) {
  const { colors } = useTheme();
  const [confirming, setConfirming] = useState(false);
  const { author } = post;
  const openProfile = () => router.push(`/u/${encodeURIComponent(author.handle)}`);

  const content = (
    <>
      {post.body.length > 0 ? (
        <Text style={[typography.body, { color: colors.text }]}>{post.body}</Text>
      ) : null}
      {post.imageUrl ? (
        <Image
          source={{ uri: post.imageUrl }}
          accessibilityRole="image"
          accessibilityLabel={`Photo in post by ${author.displayName}`}
          resizeMode="cover"
          style={[styles.image, { backgroundColor: colors.placeholderFill }]}
        />
      ) : null}
    </>
  );

  return (
    <Panel style={styles.card}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Open ${author.displayName}'s profile`}
          onPress={openProfile}
          style={({ pressed }) => [styles.author, { opacity: pressed ? 0.75 : 1 }]}
        >
          <Avatar profile={author} size={40} />
          <View style={styles.authorText}>
            <Text numberOfLines={1} style={[typography.bodyStrong, { color: colors.text }]}>
              {author.displayName}
            </Text>
            <Text numberOfLines={1} style={[typography.meta, { color: colors.textMuted }]}>
              @{author.handle} · {timeAgo(post.createdAt)}
            </Text>
          </View>
        </Pressable>
        {post.isMine && onDelete ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Delete post"
            hitSlop={4}
            onPress={() => setConfirming(true)}
            style={({ pressed }) => [styles.iconButton, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Trash2 size={18} color={colors.textMuted} strokeWidth={2} />
          </Pressable>
        ) : null}
      </View>

      {onOpen ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Open post by ${author.displayName}`}
          onPress={onOpen}
          style={({ pressed }) => [styles.content, { opacity: pressed ? 0.85 : 1 }]}
        >
          {content}
        </Pressable>
      ) : (
        <View style={styles.content}>{content}</View>
      )}

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${post.likedByMe ? 'Unlike' : 'Like'} post by ${author.displayName}`}
          accessibilityState={{ selected: post.likedByMe }}
          onPress={onToggleLike}
          style={({ pressed }) => [styles.action, { opacity: pressed ? 0.7 : 1 }]}
        >
          <Heart
            size={18}
            color={post.likedByMe ? colors.secondary : colors.textMuted}
            fill={post.likedByMe ? colors.secondary : 'none'}
            strokeWidth={2}
          />
          <Text style={[typography.metaStrong, { color: colors.text }]}>
            {post.likedByMe ? 'Liked' : 'Like'}
          </Text>
          {post.likeCount > 0 ? (
            <Text style={[typography.meta, { color: colors.textMuted }]}>{post.likeCount}</Text>
          ) : null}
        </Pressable>

        {onOpen ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Comments on this post, ${countLabel(post.commentCount, 'comment')}`}
            onPress={onOpen}
            style={({ pressed }) => [styles.action, { opacity: pressed ? 0.7 : 1 }]}
          >
            <MessageCircle size={18} color={colors.textMuted} strokeWidth={2} />
            <Text style={[typography.metaStrong, { color: colors.text }]}>Comment</Text>
            {post.commentCount > 0 ? (
              <Text style={[typography.meta, { color: colors.textMuted }]}>{post.commentCount}</Text>
            ) : null}
          </Pressable>
        ) : (
          <View
            accessible
            accessibilityLabel={countLabel(post.commentCount, 'comment')}
            style={styles.action}
          >
            <MessageCircle size={18} color={colors.textMuted} strokeWidth={2} />
            <Text style={[typography.metaStrong, { color: colors.text }]}>
              {post.commentCount > 0 ? post.commentCount : 'No comments'}
            </Text>
          </View>
        )}
      </View>

      {confirming && onDelete ? (
        <InlineConfirm
          testID="delete-post-confirm"
          message="Delete this post? Its photo and comments go with it. This cannot be undone."
          confirmLabel="Delete"
          onCancel={() => setConfirming(false)}
          onConfirm={() => {
            setConfirming(false);
            onDelete();
          }}
        />
      ) : null}
    </Panel>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  author: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minWidth: 0,
  },
  authorText: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  iconButton: {
    width: minTarget,
    height: minTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    gap: spacing.xs,
  },
  image: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: radius.cardImage,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: minTarget,
  },
});
