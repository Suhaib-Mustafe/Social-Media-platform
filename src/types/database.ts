/**
 * Typed representation of the WADAAG Supabase schema contract.
 *
 * IMPORTANT: This file must be reconciled with the real `wadaag` project
 * before production use. See docs/BACKEND_CONTRACT.md for the exact
 * tables, columns, relationships, storage buckets and RLS requirements.
 * Generate the definitive types with:
 *   npx supabase gen types typescript --project-id <project-ref> > src/types/database.ts
 */

export type LanguageCode = "so" | "en";
export type PostVisibility = "public" | "followers" | "community";
export type MediaType = "image" | "video";
export type FollowStatus = "pending" | "accepted";
export type CommunityVisibility = "public" | "private";
export type CommunityRole = "owner" | "moderator" | "member";
export type MembershipStatus = "active" | "pending";
export type ReportTargetType = "user" | "post" | "comment" | "community";
export type ReportStatus = "pending" | "reviewing" | "resolved" | "dismissed";
export type AccountRequestType = "export" | "deactivate" | "delete";

export type NotificationType =
  | "follow"
  | "follow_request"
  | "follow_accepted"
  | "post_like"
  | "comment"
  | "reply"
  | "mention"
  | "community_join"
  | "community_request"
  | "community_approved"
  | "community_rejected";

export interface ProfileRow {
  id: string;
  username: string;
  full_name: string;
  bio: string | null;
  profile_picture: string | null;
  cover_photo: string | null;
  location: string | null;
  website: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface FollowRow {
  follower_id: string;
  following_id: string;
  created_at: string;
}

export interface BlockRow {
  blocker_id: string;
  blocked_id: string;
  created_at: string;
}

export interface PostRow {
  id: string;
  user_id: string;
  community_id: string | null;
  content: string;
  visibility: PostVisibility;
  comments_enabled: boolean;
  status: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface PostMediaRow {
  id: string;
  post_id: string;
}

export interface PostLikeRow {
  post_id: string;
  user_id: string;
  created_at: string;
}

export interface CommentRow {
  id: string;
  post_id: string;
  user_id: string;
  parent_comment_id: string | null;
  content: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CommentLikeRow {
  comment_id: string;
  user_id: string;
  created_at: string;
}

export interface BookmarkRow {
  post_id: string;
  user_id: string;
  created_at: string;
}

export interface HashtagRow {
  id: string;
  name: string;
  count: number;
}

export interface PostHashtagRow {
  post_id: string;
  hashtag_id: string;
}

export interface CommunityRow {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  description: string | null;
  privacy: string | null;
  profile_picture: string | null;
  cover_photo: string | null;
  status: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CommunityMemberRow {
  community_id: string;
  user_id: string;
  role: CommunityRole;
  status: MembershipStatus;
  joined_at: string;
}

export interface CommunityJoinRequestRow {
  community_id: string;
  user_id: string;
  created_at: string;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  actor_id: string | null;
  type: NotificationType;
  entity_type: string | null;
  entity_id: string | null;
  read: boolean;
  created_at: string;
}

export interface NotificationPreferenceRow {
  user_id: string;
  follows: boolean;
  likes: boolean;
  comments: boolean;
  mentions: boolean;
  communities: boolean;
  follow_requests: boolean;
}

export interface ReportRow {
  id: string;
  reporter_id: string;
  target_type: ReportTargetType;
  target_id: string;
  reason: string;
  details: string | null;
  status: ReportStatus;
  reviewer_id: string | null;
  created_at: string;
  reviewed_at: string | null;
}

/**
 * Only deletion requests have a backing table in the live project. Export and
 * deactivation have no server-side queue yet; see docs/BACKEND_CONTRACT.md.
 */
export interface AccountDeletionRequestRow {
  id: string;
  user_id: string;
  status: string | null;
  created_at: string;
}

type Table<Row, Insert = Partial<Row>, Update = Partial<Row>> = {
  // `Record<string, unknown>` keeps explicit row interfaces assignable to the
  // postgrest-js `GenericTable` constraint. Without it, the whole schema
  // collapses to `never` for `.from()` and `.insert()` calls.
  Row: Row & Record<string, unknown>;
  Insert: Insert & Record<string, unknown>;
  Update: Update & Record<string, unknown>;
  Relationships: [];
};

export interface Database {
  public: {
    Tables: {
      profiles: Table<ProfileRow>;
      follows: Table<FollowRow>;
      blocks: Table<BlockRow>;
      posts: Table<PostRow>;
      post_media: Table<PostMediaRow>;
      post_likes: Table<PostLikeRow>;
      comments: Table<CommentRow>;
      comment_likes: Table<CommentLikeRow>;
      bookmarks: Table<BookmarkRow>;
      hashtags: Table<HashtagRow>;
      post_hashtags: Table<PostHashtagRow>;
      communities: Table<CommunityRow>;
      community_members: Table<CommunityMemberRow>;
      community_join_requests: Table<CommunityJoinRequestRow>;
      notifications: Table<NotificationRow>;
      notification_preferences: Table<NotificationPreferenceRow>;
      reports: Table<ReportRow>;
      account_deletion_requests: Table<AccountDeletionRequestRow>;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      language_code: LanguageCode;
      post_visibility: PostVisibility;
      media_type: MediaType;
      follow_status: FollowStatus;
      community_visibility: CommunityVisibility;
      community_role: CommunityRole;
      membership_status: MembershipStatus;
      report_status: ReportStatus;
      notification_type: NotificationType;
    };
    CompositeTypes: Record<string, never>;
  };
}

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
