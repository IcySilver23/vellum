/** Shapes the social backend returns to the app. */

export interface PublicProfile {
  userId: string;
  handle: string;
  displayName: string;
  bio: string;
  avatarUrl: string | null;
  createdAt: number;
}

export interface FeedPost {
  _id: string;
  author: PublicProfile;
  body: string;
  imageUrl: string | null;
  createdAt: number;
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
  isMine: boolean;
}

export interface PostComment {
  _id: string;
  author: PublicProfile;
  body: string;
  createdAt: number;
  isMine: boolean;
  canDelete: boolean;
}

export interface ProfileView {
  profile: PublicProfile;
  isMe: boolean;
  isFollowing: boolean;
  followsYou: boolean;
  isBlocked: boolean;
  isBlockedBy: boolean;
  followerCount: number;
  followingCount: number;
  postCount: number;
}

export interface PersonSummary extends PublicProfile {
  isFollowing: boolean;
  followsYou: boolean;
}

export interface ConversationSummary {
  _id: string;
  other: PublicProfile;
  lastMessage: { body: string; createdAt: number; isMine: boolean };
  lastMessageAt: number;
}

export interface ChatMessage {
  _id: string;
  sender: PublicProfile;
  body: string;
  createdAt: number;
  isMine: boolean;
}

export interface ConversationDetail {
  _id: string;
  other: PublicProfile;
  messages: ChatMessage[];
}

export type FeedScope = 'all' | 'following';
