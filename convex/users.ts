import { getAuthUserId } from '@convex-dev/auth/server';
import { ConvexError, v } from 'convex/values';

import { components, internal } from './_generated/api';
import type { Id } from './_generated/dataModel';
import { internalMutation, mutation, query } from './_generated/server';
import {
  blockedIds,
  consumeUpload,
  hasBlockBetween,
  profileForUser,
  publicProfile,
  requireProfile,
  requireUser,
} from './lib';

export const DISPLAY_NAME_MAX = 40;
export const BIO_MAX = 160;

/** Convex Auth callback: creates the app's `users` row for a new account. */
export const createUserPassword = internalMutation({
  args: {
    method: v.object({
      name: v.literal('usernamePassword'),
      profile: v.object({}),
    }),
  },
  returns: v.id('users'),
  handler: async (ctx) => {
    return await ctx.db.insert('users', {});
  },
});

/**
 * Creates the public profile row for a signed-in account on first load. The
 * username lives in the auth component, so this reads it back and copies it
 * into the profile as the initial handle and display name.
 */
export const ensureProfile = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUser(ctx);
    const existing = await profileForUser(ctx, userId);
    if (existing) return null;
    const username = await ctx.runQuery(components.authUsername.public.getUsername, { userId });
    if (!username) throw new ConvexError('Your username is not ready yet. Try again in a moment.');
    await ctx.db.insert('profiles', {
      userId,
      handle: username,
      handleLower: username.toLowerCase(),
      displayName: username,
      bio: '',
      createdAt: Date.now(),
    });
    return null;
  },
});

/** The signed-in collector's own profile, or null before sign-in or setup. */
export const current = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const profile = await profileForUser(ctx, userId);
    if (!profile) return null;
    return await publicProfile(ctx, profile);
  },
});

export const updateProfile = mutation({
  args: {
    displayName: v.string(),
    bio: v.string(),
    avatar: v.optional(v.union(v.id('_storage'), v.null())),
  },
  handler: async (ctx, args) => {
    const { profile } = await requireProfile(ctx);
    const displayName = args.displayName.trim();
    if (displayName.length < 1) throw new ConvexError('Add a display name.');
    if (displayName.length > DISPLAY_NAME_MAX) {
      throw new ConvexError(`Display names can be up to ${DISPLAY_NAME_MAX} characters.`);
    }
    const bio = args.bio.trim();
    if (bio.length > BIO_MAX) throw new ConvexError(`Bios can be up to ${BIO_MAX} characters.`);

    if (args.avatar !== undefined) {
      const oldAvatar = profile.avatar;
      if (args.avatar === null) {
        if (oldAvatar) {
          await ctx.storage.delete(oldAvatar);
          await ctx.db.patch('profiles', profile._id, { avatar: undefined });
        }
      } else if (args.avatar !== oldAvatar) {
        await consumeUpload(ctx, args.avatar, profile.userId);
        if (oldAvatar) await ctx.storage.delete(oldAvatar);
        await ctx.db.patch('profiles', profile._id, { avatar: args.avatar });
      }
    }
    await ctx.db.patch('profiles', profile._id, { displayName, bio });
    return null;
  },
});

/** Another collector's profile with the viewer's relationship to it. */
export const viewProfile = query({
  args: { handle: v.string() },
  handler: async (ctx, args) => {
    const viewerId = await getAuthUserId(ctx);
    if (!viewerId) return null;
    const handleLower = args.handle.trim().toLowerCase();
    if (!handleLower) return null;
    const profile = await ctx.db
      .query('profiles')
      .withIndex('by_handleLower', (q) => q.eq('handleLower', handleLower))
      .unique();
    if (!profile) return null;

    const blockedByMe = await ctx.db
      .query('blocks')
      .withIndex('by_pair', (q) => q.eq('blockerId', viewerId).eq('blockedId', profile.userId))
      .unique();
    const blockedMe = await ctx.db
      .query('blocks')
      .withIndex('by_pair', (q) => q.eq('blockerId', profile.userId).eq('blockedId', viewerId))
      .unique();
    const following = await ctx.db
      .query('follows')
      .withIndex('by_pair', (q) => q.eq('followerId', viewerId).eq('followingId', profile.userId))
      .unique();
    const followsYou = await ctx.db
      .query('follows')
      .withIndex('by_pair', (q) => q.eq('followerId', profile.userId).eq('followingId', viewerId))
      .unique();
    const followers = await ctx.db
      .query('follows')
      .withIndex('by_following', (q) => q.eq('followingId', profile.userId))
      .collect();
    const followingRows = await ctx.db
      .query('follows')
      .withIndex('by_follower', (q) => q.eq('followerId', profile.userId))
      .collect();
    const posts = await ctx.db
      .query('posts')
      .withIndex('by_author', (q) => q.eq('authorId', profile.userId))
      .collect();

    return {
      profile: await publicProfile(ctx, profile),
      isMe: profile.userId === viewerId,
      isFollowing: following !== null,
      followsYou: followsYou !== null,
      isBlocked: blockedByMe !== null,
      isBlockedBy: blockedMe !== null,
      followerCount: followers.length,
      followingCount: followingRows.length,
      postCount: posts.length,
    };
  },
});

/** Collectors to follow, newest first, filtered by handle or display name. */
export const people = query({
  args: { search: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const viewerId = await getAuthUserId(ctx);
    if (!viewerId) return [];
    const me = await profileForUser(ctx, viewerId);
    if (!me) return [];
    const blocked = await blockedIds(ctx, viewerId);
    const profiles = await ctx.db.query('profiles').order('desc').collect();
    const followingRows = await ctx.db
      .query('follows')
      .withIndex('by_follower', (q) => q.eq('followerId', viewerId))
      .collect();
    const followerRows = await ctx.db
      .query('follows')
      .withIndex('by_following', (q) => q.eq('followingId', viewerId))
      .collect();
    const following = new Set(followingRows.map((row) => row.followingId));
    const followers = new Set(followerRows.map((row) => row.followerId));
    const search = (args.search ?? '').trim().toLowerCase();

    const results = [];
    for (const profile of profiles) {
      if (profile.userId === viewerId) continue;
      if (blocked.has(profile.userId)) continue;
      if (
        search &&
        !profile.handleLower.includes(search) &&
        !profile.displayName.toLowerCase().includes(search)
      ) {
        continue;
      }
      results.push({
        ...(await publicProfile(ctx, profile)),
        isFollowing: following.has(profile.userId),
        followsYou: followers.has(profile.userId),
      });
      if (results.length >= 40) break;
    }
    return results;
  },
});

export const follow = mutation({
  args: { userId: v.id('users') },
  handler: async (ctx, args) => {
    const { userId } = await requireProfile(ctx);
    if (args.userId === userId) throw new ConvexError('You cannot follow yourself.');
    const target = await profileForUser(ctx, args.userId);
    if (!target) throw new ConvexError('That collector no longer exists.');
    if (await hasBlockBetween(ctx, userId, args.userId)) {
      throw new ConvexError('You cannot follow this collector.');
    }
    const existing = await ctx.db
      .query('follows')
      .withIndex('by_pair', (q) => q.eq('followerId', userId).eq('followingId', args.userId))
      .unique();
    if (existing) return null;
    await ctx.db.insert('follows', {
      followerId: userId,
      followingId: args.userId,
      createdAt: Date.now(),
    });
    return null;
  },
});

export const unfollow = mutation({
  args: { userId: v.id('users') },
  handler: async (ctx, args) => {
    const { userId } = await requireProfile(ctx);
    const existing = await ctx.db
      .query('follows')
      .withIndex('by_pair', (q) => q.eq('followerId', userId).eq('followingId', args.userId))
      .unique();
    if (existing) await ctx.db.delete('follows', existing._id);
    return null;
  },
});

export const blockUser = mutation({
  args: { userId: v.id('users') },
  handler: async (ctx, args) => {
    const { userId } = await requireProfile(ctx);
    if (args.userId === userId) throw new ConvexError('You cannot block yourself.');
    const target = await profileForUser(ctx, args.userId);
    if (!target) throw new ConvexError('That collector no longer exists.');
    const existing = await ctx.db
      .query('blocks')
      .withIndex('by_pair', (q) => q.eq('blockerId', userId).eq('blockedId', args.userId))
      .unique();
    if (!existing) {
      await ctx.db.insert('blocks', {
        blockerId: userId,
        blockedId: args.userId,
        createdAt: Date.now(),
      });
    }
    // Blocking removes follows in both directions.
    const mine: Id<'users'>[] = [userId, args.userId];
    for (const followerId of mine) {
      const followingId = followerId === userId ? args.userId : userId;
      const row = await ctx.db
        .query('follows')
        .withIndex('by_pair', (q) => q.eq('followerId', followerId).eq('followingId', followingId))
        .unique();
      if (row) await ctx.db.delete('follows', row._id);
    }
    return null;
  },
});

export const unblockUser = mutation({
  args: { userId: v.id('users') },
  handler: async (ctx, args) => {
    const { userId } = await requireProfile(ctx);
    const existing = await ctx.db
      .query('blocks')
      .withIndex('by_pair', (q) => q.eq('blockerId', userId).eq('blockedId', args.userId))
      .unique();
    if (existing) await ctx.db.delete('blocks', existing._id);
    return null;
  },
});
