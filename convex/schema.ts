import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

export default defineSchema({
  // Auth account row. Profile data lives in `profiles` so the handle can be
  // queried by the social screens.
  users: defineTable({}),
  profiles: defineTable({
    userId: v.id('users'),
    handle: v.string(),
    handleLower: v.string(),
    displayName: v.string(),
    bio: v.string(),
    avatar: v.optional(v.id('_storage')),
    createdAt: v.number(),
  })
    .index('by_user', ['userId'])
    .index('by_handleLower', ['handleLower'])
    .index('by_avatar', ['avatar']),
  posts: defineTable({
    authorId: v.id('users'),
    body: v.string(),
    image: v.optional(v.id('_storage')),
    createdAt: v.number(),
  })
    .index('by_author', ['authorId'])
    .index('by_created', ['createdAt'])
    .index('by_image', ['image']),
  likes: defineTable({
    postId: v.id('posts'),
    userId: v.id('users'),
    createdAt: v.number(),
  })
    .index('by_post', ['postId'])
    .index('by_pair', ['postId', 'userId'])
    .index('by_user', ['userId']),
  comments: defineTable({
    postId: v.id('posts'),
    authorId: v.id('users'),
    body: v.string(),
    createdAt: v.number(),
  })
    .index('by_post', ['postId', 'createdAt'])
    .index('by_author', ['authorId']),
  follows: defineTable({
    followerId: v.id('users'),
    followingId: v.id('users'),
    createdAt: v.number(),
  })
    .index('by_follower', ['followerId'])
    .index('by_following', ['followingId'])
    .index('by_pair', ['followerId', 'followingId']),
  conversations: defineTable({
    // userA is always the smaller user id, so each pair has one conversation.
    userA: v.id('users'),
    userB: v.id('users'),
    lastMessageAt: v.number(),
  })
    .index('by_userA', ['userA', 'lastMessageAt'])
    .index('by_userB', ['userB', 'lastMessageAt'])
    .index('by_pair', ['userA', 'userB']),
  messages: defineTable({
    conversationId: v.id('conversations'),
    senderId: v.id('users'),
    body: v.string(),
    createdAt: v.number(),
  }).index('by_conversation', ['conversationId', 'createdAt']),
  blocks: defineTable({
    blockerId: v.id('users'),
    blockedId: v.id('users'),
    createdAt: v.number(),
  })
    .index('by_blocker', ['blockerId'])
    .index('by_blocked', ['blockedId'])
    .index('by_pair', ['blockerId', 'blockedId']),
  reports: defineTable({
    reporterId: v.id('users'),
    targetType: v.union(v.literal('post'), v.literal('comment'), v.literal('user')),
    targetId: v.string(),
    reason: v.string(),
    createdAt: v.number(),
  }).index('by_reporter', ['reporterId']),
  // An uploaded file stays here until one post or avatar uses it.
  uploads: defineTable({
    storageId: v.id('_storage'),
    userId: v.id('users'),
    createdAt: v.number(),
    usedAt: v.optional(v.number()),
  }).index('by_storage', ['storageId']),
});
