import type {
  CommunityRole,
  CommunityVisibility,
  MediaType,
  MembershipStatus,
  NotificationType,
  PostVisibility,
} from "./database";

export interface ProfileSummary {
  id: string;
  username: string;
  full_name: string;
  avatar_url: string | null;
  is_private?: boolean;
}

export interface Profile extends ProfileSummary {
  bio: string | null;
  cover_url: string | null;
  location: string | null;
  website: string | null;
  is_private: boolean;
  is_admin: boolean;
  language: "so" | "en";
  created_at: string;
  updated_at: string;
}

export interface ProfileStats {
  followers: number;
  following: number;
  posts: number;
}

export interface PostMedia {
  id: string;
  url: string;
  media_type: MediaType;
  position: number;
}

export interface PostCommunity {
  id: string;
  name: string;
  slug: string;
  avatar_url: string | null;
  visibility: CommunityVisibility;
}

export interface Post {
  id: string;
  author_id: string;
  author: ProfileSummary;
  community: PostCommunity | null;
  content: string;
  visibility: PostVisibility;
  comments_enabled: boolean;
  created_at: string;
  updated_at: string;
  media: PostMedia[];
  like_count: number;
  comment_count: number;
  liked: boolean;
  saved: boolean;
}

export interface Comment {
  id: string;
  post_id: string;
  parent_id: string | null;
  author: ProfileSummary;
  content: string;
  created_at: string;
  updated_at: string;
  like_count: number;
  liked: boolean;
  replies: Comment[];
}

export interface Community {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  description: string | null;
  visibility: CommunityVisibility;
  avatar_url: string | null;
  cover_url: string | null;
  created_at: string;
  member_count: number;
  role: CommunityRole | null;
  membership_status: MembershipStatus | null;
}

export interface CommunityMember {
  user: ProfileSummary;
  role: CommunityRole;
  status: MembershipStatus;
  joined_at: string;
}

export interface FollowEdge {
  user: ProfileSummary;
  status: "pending" | "accepted";
  created_at: string;
}

export interface Notification {
  id: string;
  type: NotificationType;
  actor: ProfileSummary | null;
  entity_type: string | null;
  entity_id: string | null;
  read: boolean;
  created_at: string;
}

export interface NotificationPreferences {
  follows: boolean;
  likes: boolean;
  comments: boolean;
  mentions: boolean;
  communities: boolean;
  follow_requests: boolean;
}

export interface BlockedUser {
  blocked_id: string;
  user: ProfileSummary;
  created_at: string;
}

export interface Report {
  id: string;
  target_type: "user" | "post" | "comment" | "community";
  target_id: string;
  reason: string;
  details: string | null;
  status: "pending" | "reviewing" | "resolved" | "dismissed";
  created_at: string;
  reviewed_at: string | null;
  reporter: ProfileSummary | null;
}

export interface Paginated<T> {
  items: T[];
  nextCursor: string | null;
}

export type FeedSort = "latest" | "popular";

export type SearchCategory = "people" | "posts" | "communities" | "hashtags";

export interface Hashtag {
  id: string;
  tag: string;
  post_count: number;
}
