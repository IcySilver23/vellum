import { useMutation, useQuery } from 'convex/react';
import { router, useLocalSearchParams } from 'expo-router';
import { Flag, MessageCircle, Send, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { DetailHeader } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { Avatar } from '@/components/social/Avatar';
import { PostCard } from '@/components/social/PostCard';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Panel } from '@/components/ui/Panel';
import { api, type Id } from '@/features/social/convexApi';
import { AuthGate } from '@/features/social/AuthGate';
import { useToast } from '@/features/feedback/ToastProvider';
import { timeAgo } from '@/features/social/time';
import type { PostComment } from '@/features/social/types';
import {
  COMMENT_MAX,
  errorMessage,
  looksLikeId,
  validateComment,
} from '@/features/social/validation';
import { useTheme } from '@/theme/ThemeProvider';
import { minTarget, radius, spacing, typography } from '@/theme/tokens';

const REPORT_REASONS = ['Spam', 'Harassment', 'Inappropriate content', 'Something else'];

export default function PostDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const rawId = Array.isArray(params.id) ? params.id[0] : params.id;

  return (
    <Screen padBottom>
      <DetailHeader title="Post" />
      <AuthGate message="Sign in to see this post and its comments.">
        {rawId && looksLikeId(rawId) ? (
          <PostDetail postId={rawId} />
        ) : (
          <EmptyState
            icon={MessageCircle}
            title="Post not found"
            message="This link does not name a post."
            actionLabel="Back to feed"
            onAction={() => router.replace('/social')}
          />
        )}
      </AuthGate>
    </Screen>
  );
}

function PostDetail({ postId }: { postId: string }) {
  const { colors } = useTheme();
  const { showToast } = useToast();
  const id = postId as Id<'posts'>;
  const post = useQuery(api.social.post, { postId: id });
  const comments = useQuery(api.social.comments, { postId: id });
  const profile = useQuery(api.users.current);
  const toggleLike = useMutation(api.social.toggleLike);
  const deletePost = useMutation(api.social.deletePost);
  const addComment = useMutation(api.social.addComment);
  const deleteComment = useMutation(api.social.deleteComment);
  const reportPost = useMutation(api.social.report);
  const [comment, setComment] = useState('');
  const [commentError, setCommentError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reported, setReported] = useState(false);

  if (post === undefined) {
    return (
      <Text accessibilityLiveRegion="polite" style={[typography.meta, { color: colors.textMuted }]}>
        Loading post…
      </Text>
    );
  }
  if (post === null) {
    return (
      <EmptyState
        icon={MessageCircle}
        title="Post not available"
        message="This post was removed, or it is hidden because of a block."
        actionLabel="Back to feed"
        onAction={() => router.replace('/social')}
      />
    );
  }

  const like = async () => {
    try {
      await toggleLike({ postId: post._id });
    } catch (error) {
      showToast({ message: errorMessage(error, 'Could not update the like. Try again.') });
    }
  };

  const removePost = async () => {
    try {
      await deletePost({ postId: post._id });
      showToast({ message: 'Post deleted' });
      if (router.canGoBack()) router.back();
      else router.replace('/social');
    } catch (error) {
      showToast({ message: errorMessage(error, 'Could not delete the post. Try again.') });
    }
  };

  const submitComment = async () => {
    if (sending) return;
    const problem = validateComment(comment);
    if (problem) {
      setCommentError(problem);
      return;
    }
    setSending(true);
    setCommentError(null);
    try {
      await addComment({ postId: post._id, body: comment.trim() });
      setComment('');
    } catch (error) {
      setCommentError(errorMessage(error, 'Could not post the comment. Try again.'));
    } finally {
      setSending(false);
    }
  };

  const removeComment = async (commentId: string) => {
    try {
      await deleteComment({ commentId: commentId as Id<'comments'> });
      showToast({ message: 'Comment deleted' });
    } catch (error) {
      showToast({ message: errorMessage(error, 'Could not delete the comment. Try again.') });
    }
  };

  const sendReport = async (reason: string) => {
    try {
      await reportPost({ targetType: 'post', targetId: post._id, reason });
      setReportOpen(false);
      setReported(true);
      showToast({ message: 'Report saved' });
    } catch (error) {
      showToast({ message: errorMessage(error, 'Could not save the report. Try again.') });
    }
  };

  return (
    <>
      <PostCard
        post={post}
        onToggleLike={() => void like()}
        onDelete={post.isMine ? () => void removePost() : undefined}
      />

      <View style={styles.reportWrap}>
        {reported ? (
          <Text style={[typography.meta, { color: colors.textMuted }]}>
            Report saved. No moderator reviews reports in this build yet.
          </Text>
        ) : reportOpen ? (
          <Panel tone="muted" style={styles.reportPanel}>
            <Text style={[typography.metaStrong, { color: colors.text }]}>
              Why are you reporting this post?
            </Text>
            <Text style={[typography.meta, { color: colors.textMuted }]}>
              Reports are saved for review. No moderator team is active in this build yet.
            </Text>
            {REPORT_REASONS.map((reason) => (
              <Button
                key={reason}
                label={reason}
                variant="secondary"
                onPress={() => void sendReport(reason)}
              />
            ))}
            <Button label="Cancel" variant="ghost" onPress={() => setReportOpen(false)} />
          </Panel>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Report post"
            onPress={() => setReportOpen(true)}
            style={({ pressed }) => [styles.reportLink, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Flag size={14} color={colors.textMuted} strokeWidth={2} />
            <Text style={[typography.meta, { color: colors.textMuted }]}>Report post</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.commentsSection}>
        <Text accessibilityRole="header" style={[typography.section, { color: colors.text }]}>
          Comments
        </Text>

        {profile ? (
          <View style={styles.commentComposer}>
            <TextInput
              testID="comment-input"
              value={comment}
              onChangeText={(text) => {
                setComment(text);
                setCommentError(null);
              }}
              placeholder="Write a comment…"
              placeholderTextColor={colors.textMuted}
              multiline
              maxLength={COMMENT_MAX}
              editable={!sending}
              accessibilityLabel="Write a comment"
              style={[
                typography.body,
                styles.commentInput,
                { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            />
            <Button
              label={sending ? 'Sending…' : 'Send'}
              icon={Send}
              disabled={sending || comment.trim().length === 0}
              onPress={() => void submitComment()}
              testID="comment-submit"
            />
          </View>
        ) : null}

        {commentError ? (
          <Text
            accessibilityRole="alert"
            accessibilityLiveRegion="assertive"
            testID="comment-error"
            style={[typography.meta, { color: colors.error }]}
          >
            {commentError}
          </Text>
        ) : null}

        {comments === undefined ? (
          <Text style={[typography.meta, { color: colors.textMuted }]}>Loading comments…</Text>
        ) : comments.length === 0 ? (
          <Text style={[typography.meta, { color: colors.textMuted }]}>
            No comments yet. Start the conversation.
          </Text>
        ) : (
          <View style={styles.commentList}>
            {comments.map((item) => (
              <CommentRow
                key={item._id}
                comment={item}
                onDelete={() => void removeComment(item._id)}
              />
            ))}
          </View>
        )}
      </View>
    </>
  );
}

function CommentRow({ comment, onDelete }: { comment: PostComment; onDelete(): void }) {
  const { colors } = useTheme();
  return (
    <Panel style={styles.comment}>
      <View style={styles.commentHeader}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Open ${comment.author.displayName}'s profile`}
          onPress={() => router.push(`/u/${encodeURIComponent(comment.author.handle)}`)}
          style={({ pressed }) => [styles.commentAuthor, { opacity: pressed ? 0.75 : 1 }]}
        >
          <Avatar profile={comment.author} size={30} />
          <View style={styles.commentAuthorText}>
            <Text numberOfLines={1} style={[typography.metaStrong, { color: colors.text }]}>
              {comment.author.displayName}
            </Text>
            <Text numberOfLines={1} style={[typography.meta, { color: colors.textMuted }]}>
              @{comment.author.handle} · {timeAgo(comment.createdAt)}
            </Text>
          </View>
        </Pressable>
        {comment.canDelete ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Delete comment"
            hitSlop={4}
            onPress={onDelete}
            style={({ pressed }) => [styles.commentDelete, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Trash2 size={16} color={colors.textMuted} strokeWidth={2} />
          </Pressable>
        ) : null}
      </View>
      <Text style={[typography.body, { color: colors.text }]}>{comment.body}</Text>
    </Panel>
  );
}

const styles = StyleSheet.create({
  reportWrap: {
    marginTop: spacing.xs,
  },
  reportLink: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xxs,
    minHeight: minTarget,
  },
  reportPanel: {
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  commentsSection: {
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  commentComposer: {
    gap: spacing.xs,
  },
  commentInput: {
    minHeight: 80,
    borderWidth: 1,
    borderRadius: radius.panel,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  commentList: {
    gap: spacing.xs,
  },
  comment: {
    gap: spacing.xs,
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  commentAuthor: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minWidth: 0,
  },
  commentAuthorText: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  commentDelete: {
    width: minTarget,
    height: minTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
