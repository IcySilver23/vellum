import { getAuthUserId } from '@convex-dev/auth/server';
import { ConvexError, v } from 'convex/values';

import type { Doc, Id } from './_generated/dataModel';
import { mutation, query, type QueryCtx } from './_generated/server';
import {
  blockedIds,
  consumeUpload,
  hasBlockBetween,
  profileForUser,
  publicProfile,
  requireProfile,
} from './lib';

const POST_MAX = 500;
const COMMENT_MAX = 300;
const MESSAGE_MAX = 1000;
const FEED_LIMIT = 30;
const IMAGE_MAX_BYTES = 8 * 1024 * 1024;

type PostView = {
  _id: Id<'posts'>;
  author: Awaited<ReturnType<typeof publicProfile>>;
  body: string;
  imageUrl: string | null;
  createdAt: number;
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
  isMine: boolean;
};

async function postView(
  ctx: QueryCtx,
  post: Doc<'posts'>,
  viewerId: Id<'users'>,
  blocked: Set<Id<'users'>>,
): Promise<PostView | null> {
  const author = await profileForUser(ctx, post.authorId);
  if (!author) return null;
  const likes = await ctx.db
    .query('likes')
    .withIndex('by_post', (q) => q.eq('postId', post._id))
    .collect();
  const comments = await ctx.db
    .query('comments')
    .withIndex('by_post', (q) => q.eq('postId', post._id))
    .collect();
  const imageUrl = post.image ? await ctx.storage.getUrl(post.image) : null;
  return {
    _id: post._id,
    author: await publicProfile(ctx, author),
    body: post.body,
    imageUrl,
    createdAt: post.createdAt,
    likeCount: likes.filter((like) => !blocked.has(like.userId)).length,
    commentCount: comments.filter((comment) => !blocked.has(comment.authorId)).length,
    likedByMe: likes.some((like) => like.userId === viewerId),
    isMine: post.authorId === viewerId,
  };
}

/** Short-lived upload URL for a profile photo or post photo. */
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireProfile(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

/** Records a fresh upload as the signed-in collector's image. */
export const registerUpload = mutation({
  args: { storageId: v.id('_storage') },
  handler: async (ctx, args) => {
    const { userId } = await requireProfile(ctx);
    const existing = await ctx.db
      .query('uploads')
      .withIndex('by_storage', (q) => q.eq('storageId', args.storageId))
      .unique();
    if (existing) {
      if (existing.userId !== userId) {
        throw new ConvexError('Could not use that photo. Choose it again.');
      }
      if (existing.usedAt) {
        throw new ConvexError('That photo was already used. Choose another one.');
      }
      return null;
    }
    const meta = await ctx.db.system.get('_storage', args.storageId);
    if (!meta) throw new ConvexError('The photo could not be found. Try again.');
    if (!meta.contentType?.startsWith('image/')) {
      throw new ConvexError('Choose an image file.');
    }
    if (meta.size > IMAGE_MAX_BYTES) {
      throw new ConvexError('That photo is too large. Choose one under 8 MB.');
    }
    const usedByPost = await ctx.db
      .query('posts')
      .withIndex('by_image', (q) => q.eq('image', args.storageId))
      .first();
    const usedByProfile = await ctx.db
      .query('profiles')
      .withIndex('by_avatar', (q) => q.eq('avatar', args.storageId))
      .first();
    if (usedByPost || usedByProfile) {
      throw new ConvexError('That photo is already in use. Choose another one.');
    }
    await ctx.db.insert('uploads', {
      storageId: args.storageId,
      userId,
      createdAt: Date.now(),
    });
    return null;
  },
});

export const createPost = mutation({
  args: {
    body: v.string(),
    image: v.optional(v.id('_storage')),
  },
  handler: async (ctx, args) => {
    const { userId } = await requireProfile(ctx);
    const body = args.body.trim();
    if (!body && !args.image) throw new ConvexError('Write something or add a photo.');
    if (body.length > POST_MAX) {
      throw new ConvexError(`Posts can be up to ${POST_MAX} characters.`);
    }
    if (args.image) {
      await consumeUpload(ctx, args.image, userId);
    }
    return await ctx.db.insert('posts', {
      authorId: userId,
      body,
      image: args.image,
      createdAt: Date.now(),
    });
  },
});

export const deletePost = mutation({
  args: { postId: v.id('posts') },
  handler: async (ctx, args) => {
    const { userId } = await requireProfile(ctx);
    const post = await ctx.db.get('posts', args.postId);
    if (!post) return null;
    if (post.authorId !== userId) throw new ConvexError('You can only delete your own posts.');
    const likes = await ctx.db
      .query('likes')
      .withIndex('by_post', (q) => q.eq('postId', post._id))
      .collect();
    for (const like of likes) await ctx.db.delete('likes', like._id);
    const comments = await ctx.db
      .query('comments')
      .withIndex('by_post', (q) => q.eq('postId', post._id))
      .collect();
    for (const comment of comments) await ctx.db.delete('comments', comment._id);
    if (post.image) await ctx.storage.delete(post.image);
    await ctx.db.delete('posts', post._id);
    return null;
  },
});

export const toggleLike = mutation({
  args: { postId: v.id('posts') },
  handler: async (ctx, args) => {
    const { userId } = await requireProfile(ctx);
    const post = await ctx.db.get('posts', args.postId);
    if (!post) throw new ConvexError('This post is no longer available.');
    if (await hasBlockBetween(ctx, userId, post.authorId)) {
      throw new ConvexError('You cannot like this post.');
    }
    const existing = await ctx.db
      .query('likes')
      .withIndex('by_pair', (q) => q.eq('postId', post._id).eq('userId', userId))
      .unique();
    if (existing) {
      await ctx.db.delete('likes', existing._id);
    } else {
      await ctx.db.insert('likes', { postId: post._id, userId, createdAt: Date.now() });
    }
    return null;
  },
});

export const addComment = mutation({
  args: { postId: v.id('posts'), body: v.string() },
  handler: async (ctx, args) => {
    const { userId } = await requireProfile(ctx);
    const post = await ctx.db.get('posts', args.postId);
    if (!post) throw new ConvexError('This post is no longer available.');
    const body = args.body.trim();
    if (!body) throw new ConvexError('Write a comment first.');
    if (body.length > COMMENT_MAX) {
      throw new ConvexError(`Comments can be up to ${COMMENT_MAX} characters.`);
    }
    if (await hasBlockBetween(ctx, userId, post.authorId)) {
      throw new ConvexError('You cannot comment on this post.');
    }
    return await ctx.db.insert('comments', {
      postId: post._id,
      authorId: userId,
      body,
      createdAt: Date.now(),
    });
  },
});

export const deleteComment = mutation({
  args: { commentId: v.id('comments') },
  handler: async (ctx, args) => {
    const { userId } = await requireProfile(ctx);
    const comment = await ctx.db.get('comments', args.commentId);
    if (!comment) return null;
    const post = await ctx.db.get('posts', comment.postId);
    const allowed = comment.authorId === userId || post?.authorId === userId;
    if (!allowed) throw new ConvexError('You can only delete your own comments.');
    await ctx.db.delete('comments', comment._id);
    return null;
  },
});

export const report = mutation({
  args: {
    targetType: v.union(v.literal('post'), v.literal('comment'), v.literal('user')),
    targetId: v.string(),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    const { userId } = await requireProfile(ctx);
    const reason = args.reason.trim();
    if (!reason) throw new ConvexError('Choose a reason for the report.');
    if (reason.length > 200) throw new ConvexError('Keep the report reason under 200 characters.');
    if (args.targetType === 'post') {
      const postId = ctx.db.normalizeId('posts', args.targetId);
      if (!postId || !(await ctx.db.get('posts', postId))) {
        throw new ConvexError('That post is no longer available.');
      }
    } else if (args.targetType === 'comment') {
      const commentId = ctx.db.normalizeId('comments', args.targetId);
      if (!commentId || !(await ctx.db.get('comments', commentId))) {
        throw new ConvexError('That comment is no longer available.');
      }
    } else {
      const targetUserId = ctx.db.normalizeId('users', args.targetId);
      if (!targetUserId || !(await profileForUser(ctx, targetUserId))) {
        throw new ConvexError('That collector is no longer available.');
      }
    }
    await ctx.db.insert('reports', {
      reporterId: userId,
      targetType: args.targetType,
      targetId: args.targetId,
      reason,
      createdAt: Date.now(),
    });
    return null;
  },
});

export const feed = query({
  args: { scope: v.union(v.literal('all'), v.literal('following')) },
  handler: async (ctx, args): Promise<PostView[]> => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const me = await profileForUser(ctx, userId);
    if (!me) return [];
    const blocked = await blockedIds(ctx, userId);
    let following: Set<Id<'users'>> | null = null;
    if (args.scope === 'following') {
      const rows = await ctx.db
        .query('follows')
        .withIndex('by_follower', (q) => q.eq('followerId', userId))
        .collect();
      following = new Set(rows.map((row) => row.followingId));
      following.add(userId);
    }
    const posts = await ctx.db.query('posts').withIndex('by_created').order('desc').collect();
    const results: PostView[] = [];
    for (const post of posts) {
      if (blocked.has(post.authorId)) continue;
      if (following && !following.has(post.authorId)) continue;
      const view = await postView(ctx, post, userId, blocked);
      if (view) results.push(view);
      if (results.length >= FEED_LIMIT) break;
    }
    return results;
  },
});

export const post = query({
  args: { postId: v.id('posts') },
  handler: async (ctx, args): Promise<PostView | null> => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const me = await profileForUser(ctx, userId);
    if (!me) return null;
    const post = await ctx.db.get('posts', args.postId);
    if (!post) return null;
    const blocked = await blockedIds(ctx, userId);
    if (blocked.has(post.authorId)) return null;
    return await postView(ctx, post, userId, blocked);
  },
});

export const comments = query({
  args: { postId: v.id('posts') },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const post = await ctx.db.get('posts', args.postId);
    if (!post) return [];
    const blocked = await blockedIds(ctx, userId);
    if (blocked.has(post.authorId)) return [];
    const rows = await ctx.db
      .query('comments')
      .withIndex('by_post', (q) => q.eq('postId', post._id))
      .collect();
    const results = [];
    for (const row of rows) {
      if (blocked.has(row.authorId)) continue;
      const author = await profileForUser(ctx, row.authorId);
      if (!author) continue;
      results.push({
        _id: row._id,
        author: await publicProfile(ctx, author),
        body: row.body,
        createdAt: row.createdAt,
        isMine: row.authorId === userId,
        canDelete: row.authorId === userId || post.authorId === userId,
      });
    }
    return results;
  },
});

export const userPosts = query({
  args: { userId: v.id('users') },
  handler: async (ctx, args): Promise<PostView[]> => {
    const viewerId = await getAuthUserId(ctx);
    if (!viewerId) return [];
    const me = await profileForUser(ctx, viewerId);
    if (!me) return [];
    const blocked = await blockedIds(ctx, viewerId);
    if (blocked.has(args.userId)) return [];
    const posts = await ctx.db
      .query('posts')
      .withIndex('by_author', (q) => q.eq('authorId', args.userId))
      .order('desc')
      .collect();
    const results: PostView[] = [];
    for (const post of posts) {
      const view = await postView(ctx, post, viewerId, blocked);
      if (view) results.push(view);
    }
    return results;
  },
});

export const conversations = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const me = await profileForUser(ctx, userId);
    if (!me) return [];
    const blocked = await blockedIds(ctx, userId);
    const asA = await ctx.db
      .query('conversations')
      .withIndex('by_userA', (q) => q.eq('userA', userId))
      .collect();
    const asB = await ctx.db
      .query('conversations')
      .withIndex('by_userB', (q) => q.eq('userB', userId))
      .collect();
    const rows = [...asA, ...asB].sort((a, b) => b.lastMessageAt - a.lastMessageAt);
    const results = [];
    for (const row of rows) {
      const otherId = row.userA === userId ? row.userB : row.userA;
      if (blocked.has(otherId)) continue;
      const other = await profileForUser(ctx, otherId);
      if (!other) continue;
      const last = await ctx.db
        .query('messages')
        .withIndex('by_conversation', (q) => q.eq('conversationId', row._id))
        .order('desc')
        .first();
      if (!last) continue;
      results.push({
        _id: row._id,
        other: await publicProfile(ctx, other),
        lastMessage: { body: last.body, createdAt: last.createdAt, isMine: last.senderId === userId },
        lastMessageAt: row.lastMessageAt,
      });
    }
    return results;
  },
});

export const openConversation = mutation({
  args: { userId: v.id('users') },
  handler: async (ctx, args) => {
    const { userId } = await requireProfile(ctx);
    if (args.userId === userId) throw new ConvexError('You cannot message yourself.');
    const target = await profileForUser(ctx, args.userId);
    if (!target) throw new ConvexError('That collector no longer exists.');
    if (await hasBlockBetween(ctx, userId, args.userId)) {
      throw new ConvexError('Messaging is not available with this collector.');
    }
    const userA = userId < args.userId ? userId : args.userId;
    const userB = userId < args.userId ? args.userId : userId;
    const existing = await ctx.db
      .query('conversations')
      .withIndex('by_pair', (q) => q.eq('userA', userA).eq('userB', userB))
      .unique();
    if (existing) return existing._id;
    return await ctx.db.insert('conversations', {
      userA,
      userB,
      lastMessageAt: Date.now(),
    });
  },
});

export const conversation = query({
  args: { conversationId: v.id('conversations') },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const me = await profileForUser(ctx, userId);
    if (!me) return null;
    const row = await ctx.db.get('conversations', args.conversationId);
    if (!row || (row.userA !== userId && row.userB !== userId)) return null;
    const otherId = row.userA === userId ? row.userB : row.userA;
    const blocked = await blockedIds(ctx, userId);
    if (blocked.has(otherId)) return null;
    const other = await profileForUser(ctx, otherId);
    if (!other) return null;
    const otherView = await publicProfile(ctx, other);
    const myView = await publicProfile(ctx, me);
    const rows = await ctx.db
      .query('messages')
      .withIndex('by_conversation', (q) => q.eq('conversationId', row._id))
      .collect();
    return {
      _id: row._id,
      other: otherView,
      messages: rows.map((message) => ({
        _id: message._id,
        sender: message.senderId === userId ? myView : otherView,
        body: message.body,
        createdAt: message.createdAt,
        isMine: message.senderId === userId,
      })),
    };
  },
});

export const sendMessage = mutation({
  args: { conversationId: v.id('conversations'), body: v.string() },
  handler: async (ctx, args) => {
    const { userId } = await requireProfile(ctx);
    const row = await ctx.db.get('conversations', args.conversationId);
    if (!row || (row.userA !== userId && row.userB !== userId)) {
      throw new ConvexError('Conversation not found.');
    }
    const otherId = row.userA === userId ? row.userB : row.userA;
    if (await hasBlockBetween(ctx, userId, otherId)) {
      throw new ConvexError('Messaging is not available with this collector.');
    }
    const body = args.body.trim();
    if (!body) throw new ConvexError('Write a message first.');
    if (body.length > MESSAGE_MAX) {
      throw new ConvexError(`Messages can be up to ${MESSAGE_MAX} characters.`);
    }
    const now = Date.now();
    await ctx.db.insert('messages', {
      conversationId: row._id,
      senderId: userId,
      body,
      createdAt: now,
    });
    await ctx.db.patch('conversations', row._id, { lastMessageAt: now });
    return null;
  },
});
