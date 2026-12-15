import { getAuthUserId } from '@convex-dev/auth/server';
import { ConvexError } from 'convex/values';

import type { Doc, Id } from './_generated/dataModel';
import type { DatabaseReader, MutationCtx, QueryCtx } from './_generated/server';

/** The signed-in user id, or throws a message the UI can show. */
export async function requireUser(ctx: MutationCtx): Promise<Id<'users'>> {
  const userId = await getAuthUserId(ctx);
  if (!userId) throw new ConvexError('Sign in to continue.');
  return userId;
}

/** The signed-in user and their profile row. */
export async function requireProfile(
  ctx: MutationCtx,
): Promise<{ userId: Id<'users'>; profile: Doc<'profiles'> }> {
  const userId = await requireUser(ctx);
  const profile = await profileForUser(ctx, userId);
  if (!profile) throw new ConvexError('Your profile is not ready yet. Try again in a moment.');
  return { userId, profile };
}

export async function profileForUser(
  ctx: { db: DatabaseReader },
  userId: Id<'users'>,
): Promise<Doc<'profiles'> | null> {
  return await ctx.db
    .query('profiles')
    .withIndex('by_user', (q) => q.eq('userId', userId))
    .unique();
}

/** The fields of a profile that other signed-in collectors can see. */
export async function publicProfile(
  ctx: { storage: QueryCtx['storage'] },
  profile: Doc<'profiles'>,
) {
  const avatarUrl = profile.avatar ? await ctx.storage.getUrl(profile.avatar) : null;
  return {
    userId: profile.userId as string,
    handle: profile.handle,
    displayName: profile.displayName,
    bio: profile.bio,
    avatarUrl,
    createdAt: profile.createdAt,
  };
}

/** Everyone the user has blocked, plus everyone who has blocked the user. */
export async function blockedIds(
  ctx: { db: DatabaseReader },
  userId: Id<'users'>,
): Promise<Set<Id<'users'>>> {
  const blocked = new Set<Id<'users'>>();
  const byMe = await ctx.db
    .query('blocks')
    .withIndex('by_blocker', (q) => q.eq('blockerId', userId))
    .collect();
  for (const row of byMe) blocked.add(row.blockedId);
  const byThem = await ctx.db
    .query('blocks')
    .withIndex('by_blocked', (q) => q.eq('blockedId', userId))
    .collect();
  for (const row of byThem) blocked.add(row.blockerId);
  return blocked;
}

/** Uses an uploaded file once, only for the collector who uploaded it. */
export async function consumeUpload(
  ctx: MutationCtx,
  storageId: Id<'_storage'>,
  userId: Id<'users'>,
): Promise<void> {
  const upload = await ctx.db
    .query('uploads')
    .withIndex('by_storage', (q) => q.eq('storageId', storageId))
    .unique();
  if (!upload || upload.userId !== userId || upload.usedAt) {
    throw new ConvexError('Add the photo again before saving.');
  }
  await ctx.db.patch('uploads', upload._id, { usedAt: Date.now() });
}

/** True when either collector has blocked the other. */
export async function hasBlockBetween(
  ctx: { db: DatabaseReader },
  a: Id<'users'>,
  b: Id<'users'>,
): Promise<boolean> {
  const forward = await ctx.db
    .query('blocks')
    .withIndex('by_pair', (q) => q.eq('blockerId', a).eq('blockedId', b))
    .unique();
  if (forward) return true;
  const reverse = await ctx.db
    .query('blocks')
    .withIndex('by_pair', (q) => q.eq('blockerId', b).eq('blockedId', a))
    .unique();
  return reverse !== null;
}
