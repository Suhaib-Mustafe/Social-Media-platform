import { supabase } from "@/lib/supabase/client";
import { AppError, normalizeError } from "@/lib/errors";
import { extractHashtags } from "@/lib/format";
import type {
  FeedSort,
  Paginated,
  Post,
  PostCommunity,
  PostMedia,
} from "@/types/models";
import type { PostRow, PostVisibility } from "@/types/database";
import { mapProfileSummary, mapVisibility, type RawProfile } from "./mappers";

interface RawPostCommunity {
  id: string;
  name: string;
  slug: string;
  avatar_url?: string | null;
  profile_picture?: string | null;
  privacy?: string | null;
}

interface PostQueryRow extends PostRow {
  author: RawProfile;
  community: RawPostCommunity | null;
  media: PostMedia[] | null;
}

const POST_SELECT = `
  id, user_id, community_id, content, visibility, comments_enabled, created_at, updated_at,
  author:profiles!posts_user_id_fkey(id, username, full_name, avatar_url:profile_picture),
  community:communities!posts_community_id_fkey(id, name, slug, avatar_url:profile_picture, privacy)
`;

const PAGE_SIZE = 10;

export const POST_CREATED_EVENT = "wadaag:post-created";

function mapPost(row: PostQueryRow): Post {
  const community: PostCommunity | null = row.community
    ? {
        id: row.community.id,
        name: row.community.name,
        slug: row.community.slug,
        avatar_url: row.community.avatar_url ?? row.community.profile_picture ?? null,
        visibility: mapVisibility(row.community.privacy),
      }
    : null;

  return {
    id: row.id,
    author_id: row.user_id,
    author: mapProfileSummary(row.author),
    community,
    content: row.content,
    visibility: row.visibility,
    comments_enabled: row.comments_enabled,
    created_at: row.created_at,
    updated_at: row.updated_at,
    // The live schema has no usable media columns on post_media yet.
    media: [],
    like_count: 0,
    comment_count: 0,
    liked: false,
    saved: false,
  };
}

async function attachEngagement(posts: Post[], meId: string | null): Promise<Post[]> {
  if (posts.length === 0) return posts;
  const ids = posts.map((post) => post.id);

  const [likes, comments, mine, bookmarks] = await Promise.all([
    supabase.from("post_likes").select("post_id").in("post_id", ids),
    supabase.from("comments").select("post_id").in("post_id", ids),
    meId
      ? supabase.from("post_likes").select("post_id").eq("user_id", meId).in("post_id", ids)
      : Promise.resolve({ data: [], error: null }),
    meId
      ? supabase.from("bookmarks").select("post_id").eq("user_id", meId).in("post_id", ids)
      : Promise.resolve({ data: [], error: null }),
  ]);

  // Engagement tables may be protected by RLS or not exist yet. The post
  // itself should still render, so failures are non-fatal and logged.
  for (const result of [likes, comments, mine, bookmarks]) {
    if (result.error) console.warn("[WADAAG] Engagement lookup failed", normalizeError(result.error));
  }

  const likesByPost = new Map<string, number>();
  for (const row of (likes.data ?? []) as Array<{ post_id: string }>) {
    likesByPost.set(row.post_id, (likesByPost.get(row.post_id) ?? 0) + 1);
  }
  const commentsByPost = new Map<string, number>();
  for (const row of (comments.data ?? []) as Array<{ post_id: string }>) {
    commentsByPost.set(row.post_id, (commentsByPost.get(row.post_id) ?? 0) + 1);
  }
  const liked = new Set(((mine.data ?? []) as Array<{ post_id: string }>).map((row) => row.post_id));
  const saved = new Set(
    ((bookmarks.data ?? []) as Array<{ post_id: string }>).map((row) => row.post_id),
  );

  return posts.map((post) => ({
    ...post,
    like_count: likesByPost.get(post.id) ?? 0,
    comment_count: commentsByPost.get(post.id) ?? 0,
    liked: liked.has(post.id),
    saved: saved.has(post.id),
  }));
}

async function getFollowedIds(meId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from("follows")
    .select("following_id")
    .eq("follower_id", meId);
  if (error) {
    // RLS may block follow reads for some roles/projects; fall back to own posts.
    console.warn("[WADAAG] Follow lookup failed", normalizeError(error));
    return [];
  }
  return (data ?? []).map((row) => row.following_id);
}

async function getActiveCommunityIds(meId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from("community_members")
    .select("community_id")
    .eq("user_id", meId);
  if (error) {
    console.warn("[WADAAG] Community membership lookup failed", normalizeError(error));
    return [];
  }
  return (data ?? []).map((row) => row.community_id);
}

function rankPopular(posts: Post[]): Post[] {
  return [...posts].sort((a, b) => {
    const aScore = a.like_count * 2 + a.comment_count * 3;
    const bScore = b.like_count * 2 + b.comment_count * 3;
    if (aScore !== bScore) return bScore - aScore;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
}

export async function getHomeFeed(options: {
  meId: string;
  sort: FeedSort;
  cursor?: string | null;
  limit?: number;
}): Promise<Paginated<Post>> {
  const limit = options.limit ?? PAGE_SIZE;
  const [followingIds, communityIds] = await Promise.all([
    getFollowedIds(options.meId),
    getActiveCommunityIds(options.meId),
  ]);

  const scope = [`user_id.eq.${options.meId}`];
  if (followingIds.length > 0) {
    scope.push(`user_id.in.(${followingIds.join(",")})`);
  }
  if (communityIds.length > 0) {
    scope.push(`community_id.in.(${communityIds.join(",")})`);
  }

  let query = supabase
    .from("posts")
    .select<string, PostQueryRow>(POST_SELECT)
    .or(scope.join(","));

  if (options.cursor) query = query.lt("created_at", options.cursor);

  const { data, error } = await query
    .order("created_at", { ascending: false })
    .limit(limit + 1);

  if (error) throw normalizeError(error);

  const rows = (data ?? []) as PostQueryRow[];
  const hasMore = rows.length > limit;
  const pageRows = hasMore ? rows.slice(0, limit) : rows;
  let posts = pageRows.map(mapPost);
  posts = await attachEngagement(posts, options.meId);
  if (options.sort === "popular") posts = rankPopular(posts);

  return {
    items: posts,
    nextCursor: hasMore ? pageRows[pageRows.length - 1]?.created_at ?? null : null,
  };
}

export async function getCommunityFeed(options: {
  communityId: string;
  meId: string;
  sort: FeedSort;
  cursor?: string | null;
  limit?: number;
}): Promise<Paginated<Post>> {
  const limit = options.limit ?? PAGE_SIZE;
  let query = supabase
    .from("posts")
    .select<string, PostQueryRow>(POST_SELECT)
    .eq("community_id", options.communityId);

  if (options.cursor) query = query.lt("created_at", options.cursor);

  const { data, error } = await query
    .order("created_at", { ascending: false })
    .limit(limit + 1);

  if (error) throw normalizeError(error);

  const rows = (data ?? []) as PostQueryRow[];
  const hasMore = rows.length > limit;
  const pageRows = hasMore ? rows.slice(0, limit) : rows;
  let posts = pageRows.map(mapPost);
  posts = await attachEngagement(posts, options.meId);
  if (options.sort === "popular") posts = rankPopular(posts);

  return {
    items: posts,
    nextCursor: hasMore ? pageRows[pageRows.length - 1]?.created_at ?? null : null,
  };
}

export async function getExplorePosts(options: {
  meId: string;
  sort: FeedSort;
  cursor?: string | null;
  limit?: number;
}): Promise<Paginated<Post>> {
  const limit = options.limit ?? PAGE_SIZE;
  let query = supabase
    .from("posts")
    .select<string, PostQueryRow>(POST_SELECT)
    .eq("visibility", "public");

  if (options.cursor) query = query.lt("created_at", options.cursor);

  const { data, error } = await query
    .order("created_at", { ascending: false })
    .limit(limit + 1);

  if (error) throw normalizeError(error);

  const rows = (data ?? []) as PostQueryRow[];
  const hasMore = rows.length > limit;
  const pageRows = hasMore ? rows.slice(0, limit) : rows;
  let posts = pageRows.map(mapPost);
  posts = await attachEngagement(posts, options.meId);
  if (options.sort === "popular") posts = rankPopular(posts);

  return {
    items: posts,
    nextCursor: hasMore ? pageRows[pageRows.length - 1]?.created_at ?? null : null,
  };
}

export async function getPostsByAuthor(options: {
  authorId: string;
  meId: string;
  limit?: number;
}): Promise<Post[]> {
  const { data, error } = await supabase
    .from("posts")
    .select<string, PostQueryRow>(POST_SELECT)
    .eq("user_id", options.authorId)
    .order("created_at", { ascending: false })
    .limit(options.limit ?? 20);

  if (error) throw normalizeError(error);
  return attachEngagement(((data ?? []) as PostQueryRow[]).map(mapPost), options.meId);
}

export async function getPostById(postId: string, meId: string): Promise<Post | null> {
  const { data, error } = await supabase
    .from("posts")
    .select<string, PostQueryRow>(POST_SELECT)
    .eq("id", postId)
    .maybeSingle();

  if (error) throw normalizeError(error);
  if (!data) return null;
  const [post] = await attachEngagement([mapPost(data as PostQueryRow)], meId);
  return post;
}

export async function getSavedPosts(meId: string): Promise<Post[]> {
  const { data: bookmarks, error: bookmarkError } = await supabase
    .from("bookmarks")
    .select("post_id, created_at")
    .eq("user_id", meId)
    .order("created_at", { ascending: false });

  if (bookmarkError) throw normalizeError(bookmarkError);
  const ids = (bookmarks ?? []).map((row) => row.post_id);
  if (ids.length === 0) return [];

  const { data, error } = await supabase
    .from("posts")
    .select<string, PostQueryRow>(POST_SELECT)
    .in("id", ids);

  if (error) throw normalizeError(error);

  const order = new Map(ids.map((id, index) => [id, index]));
  const posts = ((data ?? []) as PostQueryRow[])
    .map(mapPost)
    .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));

  return attachEngagement(posts, meId);
}

export interface CreatePostInput {
  authorId: string;
  content: string;
  visibility: PostVisibility;
  communityId: string | null;
  commentsEnabled: boolean;
  files: File[];
  authorIsPrivate: boolean;
}

export async function createPost(
  input: CreatePostInput,
  _onUploadProgress?: (completed: number, total: number) => void,
): Promise<Post> {
  const content = input.content.trim();
  if (!content && input.files.length === 0) throw new AppError("validation", "empty_post");
  if (input.visibility === "public" && input.authorIsPrivate) {
    throw new AppError("validation", "private_account_public_post");
  }
  if (input.files.length > 0) {
    // Storage buckets and media columns are missing from the live project.
    // Refuse the upload with a clear error instead of fabricating a media post.
    throw new AppError("validation", "media_not_supported");
  }
  if (input.visibility === "community") {
    if (!input.communityId) throw new AppError("validation", "community_required");
    const { data: membership, error: membershipError } = await supabase
      .from("community_members")
      .select("role")
      .eq("community_id", input.communityId)
      .eq("user_id", input.authorId)
      .maybeSingle();
    if (membershipError) throw normalizeError(membershipError);
    if (!membership) throw new AppError("forbidden", "community_membership_required");
  }

  const postId = crypto.randomUUID();
  const { error } = await supabase
    .from("posts")
    .insert({
      id: postId,
      user_id: input.authorId,
      content,
      visibility: input.visibility,
      community_id: input.visibility === "community" ? input.communityId : null,
      comments_enabled: input.commentsEnabled,
    })
    .select("id")
    .single();

  if (error) throw normalizeError(error);

  const tags = extractHashtags(content);
  if (tags.length > 0) {
    try {
      const { data: hashtagRows, error: hashtagError } = await supabase
        .from("hashtags")
        .upsert(
          tags.map((tag) => ({ name: tag })),
          { onConflict: "name" },
        )
        .select("id, name");
      if (hashtagError) throw hashtagError;

      if (hashtagRows && hashtagRows.length > 0) {
        const { error: linkError } = await supabase.from("post_hashtags").insert(
          hashtagRows.map((tag) => ({ post_id: postId, hashtag_id: tag.id })),
        );
        if (linkError) throw linkError;
      }
    } catch (tagError) {
      // Hashtags are a secondary index. The post itself succeeded; surface the
      // indexing problem in the console instead of losing the user's content.
      console.warn("[WADAAG] Hashtag indexing failed", normalizeError(tagError));
    }
  }

  const post = await getPostById(postId, input.authorId);
  if (!post) throw new AppError("unknown", "post_not_returned");
  return post;
}

export async function deletePost(postId: string) {
  const { error } = await supabase.from("posts").delete().eq("id", postId);
  if (error) throw normalizeError(error);
}

export async function setPostLike(meId: string, postId: string, liked: boolean) {
  if (liked) {
    const { error } = await supabase
      .from("post_likes")
      .delete()
      .eq("user_id", meId)
      .eq("post_id", postId);
    if (error) throw normalizeError(error);
  } else {
    const { error } = await supabase.from("post_likes").insert({ user_id: meId, post_id: postId });
    if (error) throw normalizeError(error);
  }
  return !liked;
}

export async function searchPublicPosts(query: string, meId: string, limit = 20): Promise<Post[]> {
  const { data, error } = await supabase
    .from("posts")
    .select<string, PostQueryRow>(POST_SELECT)
    .eq("visibility", "public")
    .ilike("content", `%${query.trim()}%`)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw normalizeError(error);
  return attachEngagement(((data ?? []) as PostQueryRow[]).map(mapPost), meId);
}

export async function getPostsByHashtag(tag: string, meId: string, limit = 20): Promise<Post[]> {
  const normalized = tag.replace(/^#/, "").trim().toLowerCase();
  if (!normalized) return [];

  const { data: hashtag, error: hashtagError } = await supabase
    .from("hashtags")
    .select("id")
    .eq("name", normalized)
    .maybeSingle();
  if (hashtagError) throw normalizeError(hashtagError);
  if (!hashtag) return [];

  const { data: links, error: linkError } = await supabase
    .from("post_hashtags")
    .select("post_id")
    .eq("hashtag_id", hashtag.id)
    .limit(100);
  if (linkError) throw normalizeError(linkError);

  const ids = (links ?? []).map((row) => row.post_id);
  if (ids.length === 0) return [];

  const { data, error } = await supabase
    .from("posts")
    .select<string, PostQueryRow>(POST_SELECT)
    .in("id", ids)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw normalizeError(error);

  return attachEngagement(((data ?? []) as PostQueryRow[]).map(mapPost), meId);
}

export async function setPostSaved(meId: string, postId: string, saved: boolean) {
  if (saved) {
    const { error } = await supabase
      .from("bookmarks")
      .delete()
      .eq("user_id", meId)
      .eq("post_id", postId);
    if (error) throw normalizeError(error);
  } else {
    const { error } = await supabase.from("bookmarks").insert({ user_id: meId, post_id: postId });
    if (error) throw normalizeError(error);
  }
  return !saved;
}
