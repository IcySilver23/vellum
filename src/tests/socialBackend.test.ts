/** @jest-environment node */
import { convexTest } from 'convex-test';

import * as generatedApi from '../../convex/_generated/api';
import { api } from '../../convex/_generated/api';
import type { Id } from '../../convex/_generated/dataModel';
import * as libModule from '../../convex/lib';
import * as socialModule from '../../convex/social';
import * as usersModule from '../../convex/users';
import schema from '../../convex/schema';

// The real auth component needs a Vite test setup. These tests only need the
// signed-in user id, so the auth lookup returns the identity subject.
jest.mock('@convex-dev/auth/server', () => ({
  getAuthUserId: async (ctx: {
    auth: { getUserIdentity(): Promise<{ subject?: string } | null> };
  }) => {
    const identity = await ctx.auth.getUserIdentity();
    return identity?.subject ?? null;
  },
}));

const modules = {
  // convex-test finds the module root from a `_generated` path.
  '_generated/api.js': async () => generatedApi,
  'lib.ts': async () => libModule,
  'social.ts': async () => socialModule,
  'users.ts': async () => usersModule,
};

function setup() {
  return convexTest(schema, modules);
}

type Test = ReturnType<typeof setup>;

async function seedUser(t: Test, handle: string): Promise<Id<'users'>> {
  return await t.run(async (ctx) => {
    const userId = await ctx.db.insert('users', {});
    await ctx.db.insert('profiles', {
      userId,
      handle,
      handleLower: handle,
      displayName: handle.charAt(0).toUpperCase() + handle.slice(1),
      bio: '',
      createdAt: Date.now(),
    });
    return userId;
  });
}

function as(t: Test, userId: Id<'users'>) {
  return t.withIdentity({ subject: userId });
}

async function storeFile(
  t: Test,
  contentType: string,
  size = 4,
): Promise<Id<'_storage'>> {
  return await t.run(async (ctx) => {
    return await ctx.storage.store(new Blob([new Uint8Array(size)], { type: contentType }));
  });
}

describe('Social permissions', () => {
  it('rejects signed-out writes and returns an empty feed', async () => {
    const t = setup();
    const alice = await seedUser(t, 'alice');

    await expect(t.mutation(api.users.follow, { userId: alice })).rejects.toThrow(
      'Sign in to continue.',
    );
    await expect(t.mutation(api.social.generateUploadUrl, {})).rejects.toThrow(
      'Sign in to continue.',
    );
    expect(await t.query(api.social.feed, { scope: 'all' })).toEqual([]);
  });

  it('lets only the author delete a post and only the owners delete a comment', async () => {
    const t = setup();
    const alice = await seedUser(t, 'alice');
    const bob = await seedUser(t, 'bob');
    const carol = await seedUser(t, 'carol');
    const asAlice = as(t, alice);
    const asBob = as(t, bob);
    const asCarol = as(t, carol);

    const postId = await asAlice.mutation(api.social.createPost, { body: 'Hello' });
    await expect(asBob.mutation(api.social.deletePost, { postId })).rejects.toThrow(
      'You can only delete your own posts.',
    );

    const bobComment = await asBob.mutation(api.social.addComment, {
      postId,
      body: 'Nice post',
    });
    await expect(
      asCarol.mutation(api.social.deleteComment, { commentId: bobComment }),
    ).rejects.toThrow('You can only delete your own comments.');
    await asBob.mutation(api.social.deleteComment, { commentId: bobComment });

    const secondComment = await asBob.mutation(api.social.addComment, {
      postId,
      body: 'One more',
    });
    await asAlice.mutation(api.social.deleteComment, { commentId: secondComment });
    expect(await asAlice.query(api.social.comments, { postId })).toEqual([]);
  });

  it('validates profile fields and report targets', async () => {
    const t = setup();
    const alice = await seedUser(t, 'alice');
    const asAlice = as(t, alice);

    await expect(
      asAlice.mutation(api.users.updateProfile, { displayName: ' ', bio: '' }),
    ).rejects.toThrow('Add a display name.');
    await expect(
      asAlice.mutation(api.social.report, {
        targetType: 'post',
        targetId: 'not-an-id',
        reason: 'Spam',
      }),
    ).rejects.toThrow('That post is no longer available.');
    await expect(
      asAlice.mutation(api.social.report, {
        targetType: 'user',
        targetId: 'not-an-id',
        reason: 'Spam',
      }),
    ).rejects.toThrow('That collector is no longer available.');
  });
});

describe('blocking', () => {
  it('removes follows and blocks follows, likes, comments and messages both ways', async () => {
    const t = setup();
    const alice = await seedUser(t, 'alice');
    const bob = await seedUser(t, 'bob');
    const asAlice = as(t, alice);
    const asBob = as(t, bob);

    const postId = await asAlice.mutation(api.social.createPost, { body: 'Alice post' });
    await asAlice.mutation(api.users.follow, { userId: bob });
    await asBob.mutation(api.users.follow, { userId: alice });
    await asBob.mutation(api.social.toggleLike, { postId });
    await asBob.mutation(api.social.addComment, { postId, body: 'Before block' });
    const conversationId = await asBob.mutation(api.social.openConversation, {
      userId: alice,
    });
    await asBob.mutation(api.social.sendMessage, {
      conversationId,
      body: 'Hi Alice',
    });

    await asAlice.mutation(api.users.blockUser, { userId: bob });

    expect(await asAlice.query(api.users.viewProfile, { handle: 'bob' })).toMatchObject({
      isBlocked: true,
      followerCount: 0,
      followingCount: 0,
    });
    expect(await asBob.query(api.users.viewProfile, { handle: 'alice' })).toMatchObject({
      isBlockedBy: true,
    });
    expect(await asAlice.query(api.social.post, { postId })).toMatchObject({
      likeCount: 0,
      commentCount: 0,
    });
    expect(await asAlice.query(api.social.comments, { postId })).toEqual([]);

    await expect(asBob.mutation(api.users.follow, { userId: alice })).rejects.toThrow(
      'You cannot follow this collector.',
    );
    await expect(asBob.mutation(api.social.toggleLike, { postId })).rejects.toThrow(
      'You cannot like this post.',
    );
    await expect(
      asBob.mutation(api.social.addComment, { postId, body: 'After block' }),
    ).rejects.toThrow('You cannot comment on this post.');
    await expect(
      asBob.mutation(api.social.openConversation, { userId: alice }),
    ).rejects.toThrow('Messaging is not available with this collector.');
    await expect(
      asBob.mutation(api.social.sendMessage, { conversationId, body: 'After block' }),
    ).rejects.toThrow('Messaging is not available with this collector.');

    expect(await asBob.query(api.social.feed, { scope: 'all' })).toEqual([]);
    expect(await asBob.query(api.social.userPosts, { userId: alice })).toEqual([]);
    expect(await asBob.query(api.social.conversations, {})).toEqual([]);
    expect(await asBob.query(api.social.conversation, { conversationId })).toBeNull();
    expect(await asAlice.query(api.social.conversations, {})).toEqual([]);
    expect(await asAlice.query(api.social.conversation, { conversationId })).toBeNull();

    await asAlice.mutation(api.users.unblockUser, { userId: bob });
    expect(await asBob.query(api.users.viewProfile, { handle: 'alice' })).toMatchObject({
      isFollowing: false,
    });
    expect(await asBob.query(api.social.conversation, { conversationId })).toMatchObject({
      messages: [{ body: 'Hi Alice', isMine: true }],
    });
    await asBob.mutation(api.social.sendMessage, {
      conversationId,
      body: 'Hello again',
    });
    await asBob.mutation(api.users.follow, { userId: alice });
    expect(await asBob.query(api.users.viewProfile, { handle: 'alice' })).toMatchObject({
      isFollowing: true,
    });
  });
});

describe('messages', () => {
  it('reuses one conversation per pair and hides empty chats', async () => {
    const t = setup();
    const alice = await seedUser(t, 'alice');
    const bob = await seedUser(t, 'bob');
    const asAlice = as(t, alice);
    const asBob = as(t, bob);

    const first = await asAlice.mutation(api.social.openConversation, { userId: bob });
    const second = await asAlice.mutation(api.social.openConversation, { userId: bob });
    expect(second).toBe(first);
    expect(await asBob.query(api.social.conversations, {})).toEqual([]);

    await asAlice.mutation(api.social.sendMessage, {
      conversationId: first,
      body: 'Hello Bob',
    });
    const list = await asBob.query(api.social.conversations, {});
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({
      _id: first,
      lastMessage: { body: 'Hello Bob', isMine: false },
    });
    expect(await asBob.query(api.social.conversation, { conversationId: first })).toMatchObject(
      { messages: [{ body: 'Hello Bob', isMine: false }] },
    );
  });

  it('rejects empty, long and non-participant messages', async () => {
    const t = setup();
    const alice = await seedUser(t, 'alice');
    const bob = await seedUser(t, 'bob');
    const carol = await seedUser(t, 'carol');
    const asAlice = as(t, alice);
    const asCarol = as(t, carol);

    const conversationId = await asAlice.mutation(api.social.openConversation, {
      userId: bob,
    });
    await expect(
      asCarol.query(api.social.conversation, { conversationId }),
    ).resolves.toBeNull();
    await expect(
      asCarol.mutation(api.social.sendMessage, { conversationId, body: 'Hi' }),
    ).rejects.toThrow('Conversation not found.');
    await expect(
      asAlice.mutation(api.social.sendMessage, { conversationId, body: '   ' }),
    ).rejects.toThrow('Write a message first.');
    await expect(
      asAlice.mutation(api.social.sendMessage, {
        conversationId,
        body: 'x'.repeat(1001),
      }),
    ).rejects.toThrow('Messages can be up to 1000 characters.');
    await expect(
      asAlice.mutation(api.social.openConversation, { userId: alice }),
    ).rejects.toThrow('You cannot message yourself.');
  });
});

describe('uploads', () => {
  it('accepts one image per account and rejects reuse, foreign files and unregistered photos', async () => {
    const t = setup();
    const alice = await seedUser(t, 'alice');
    const bob = await seedUser(t, 'bob');
    const asAlice = as(t, alice);
    const asBob = as(t, bob);

    const image = await storeFile(t, 'image/png');
    await asAlice.mutation(api.social.registerUpload, { storageId: image });
    await expect(
      asBob.mutation(api.social.registerUpload, { storageId: image }),
    ).rejects.toThrow('Could not use that photo.');

    const postId = await asAlice.mutation(api.social.createPost, { body: '', image });
    expect(postId).toBeTruthy();
    await expect(
      asAlice.mutation(api.social.registerUpload, { storageId: image }),
    ).rejects.toThrow('That photo was already used.');
    await expect(
      asAlice.mutation(api.social.createPost, { body: 'No photo', image }),
    ).rejects.toThrow('Add the photo again before saving.');

    const unregistered = await storeFile(t, 'image/png');
    await expect(
      asAlice.mutation(api.social.createPost, { body: 'No photo', image: unregistered }),
    ).rejects.toThrow('Add the photo again before saving.');
    await expect(
      asAlice.mutation(api.users.updateProfile, {
        displayName: 'Alice',
        bio: '',
        avatar: unregistered,
      }),
    ).rejects.toThrow('Add the photo again before saving.');

    const bobImage = await storeFile(t, 'image/png');
    await asBob.mutation(api.social.registerUpload, { storageId: bobImage });
    await expect(
      asAlice.mutation(api.social.createPost, { body: 'Steal', image: bobImage }),
    ).rejects.toThrow('Add the photo again before saving.');
  });

  it('rejects non-image and oversized files', async () => {
    const t = setup();
    const alice = await seedUser(t, 'alice');
    const asAlice = as(t, alice);

    const text = await storeFile(t, 'text/plain');
    await expect(
      asAlice.mutation(api.social.registerUpload, { storageId: text }),
    ).rejects.toThrow('Choose an image file.');

    const oversized = await storeFile(t, 'image/png', 8 * 1024 * 1024 + 1);
    await expect(
      asAlice.mutation(api.social.registerUpload, { storageId: oversized }),
    ).rejects.toThrow('That photo is too large.');
  });

  it('rejects a photo already used by a profile', async () => {
    const t = setup();
    const alice = await seedUser(t, 'alice');
    const bob = await seedUser(t, 'bob');
    const asAlice = as(t, alice);
    const asBob = as(t, bob);

    const avatar = await storeFile(t, 'image/png');
    await asAlice.mutation(api.social.registerUpload, { storageId: avatar });
    await asAlice.mutation(api.users.updateProfile, {
      displayName: 'Alice',
      bio: '',
      avatar,
    });
    await expect(
      asBob.mutation(api.social.registerUpload, { storageId: avatar }),
    ).rejects.toThrow('Could not use that photo.');
  });
});
