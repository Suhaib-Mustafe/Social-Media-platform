import { supabase } from "@/lib/supabase/client";
import { AppError, normalizeError } from "@/lib/errors";
import type { Comment, Paginated } from "@/types/models";
import type { CommentRow } from "@/types/database";
import { mapProfileSummary, type RawProfile } from "./mappers";

interface CommentQueryRow extends CommentRow {
  author_id: string;
  parent_id: string | null;
  author: RawProfile;
}

const COMMENT_SELECT = `
  id, post_id, author_id:user_id, parent_id:parent_comment_id, content, created_at, updated_at,
  author:profiles!comments_user_id_fkey(id, username, full_name, avatar_url:profile_picture)
`;

const PAGE_SIZE = 20;

function mapComment(row: CommentQueryRow): Comment {
  return {
    id: row.id,
    post_id: row.post_id,
    parent_id: row.parent_id,
    author: mapProfileSummary(row.author),
    content: row.content,
    created_at: row.created_at,
    updated_at: row.updated_at,
    like_count: 0,
    liked: false,
    replies: [],
  };
}

async function attachCommentLikes(comments: Comment[], meId: string | null): Promise<Comment[]> {
  if (!meId || comments.length === 0) return comments;
  const { data, error } = await supabase
    .from("comment_likes")
    .select("comment_id")
    .eq("user_id", meId)
    .in("comment_id", comments.map((comment) => comment.id));

  if (error) {
    // Optional interaction data; the comment thread still renders.
    console.warn("[WADAAG] Comment like lookup failed", normalizeError(error));
    return comments;
  }
  const liked = new Set((data ?? []).map((row) => row.comment_id));
  return comments.map((comment) => ({ ...comment, liked: liked.has(comment.id) }));
}

export async function getComments(options: {
  postId: string;
  meId: string | null;
  sort: "oldest" | "newest";
  cursor?: string | null;
  limit?: number;
}): Promise<Paginated<Comment>> {
  const limit = options.limit ?? PAGE_SIZE;
  let query = supabase
    .from("comments")
    .select<string, CommentQueryRow>(COMMENT_SELECT)
    .eq("post_id", options.postId)
    .is("parent_comment_id", null);

  if (options.cursor) {
    query =
      options.sort === "oldest"
        ? query.gt("created_at", options.cursor)
        : query.lt("created_at", options.cursor);
  }

  const { data, error } = await query
    .order("created_at", { ascending: options.sort === "oldest" })
    .limit(limit + 1);

  if (error) throw normalizeError(error);

  const rows = (data ?? []) as CommentQueryRow[];
  const hasMore = rows.length > limit;
  const pageRows = hasMore ? rows.slice(0, limit) : rows;
  const topLevel = pageRows.map(mapComment);

  let replies: Comment[] = [];
  if (topLevel.length > 0) {
    const { data: replyRows, error: replyError } = await supabase
      .from("comments")
      .select<string, CommentQueryRow>(COMMENT_SELECT)
      .in("parent_comment_id", topLevel.map((comment) => comment.id))
      .order("created_at", { ascending: true });

    if (replyError) throw normalizeError(replyError);
    replies = ((replyRows ?? []) as CommentQueryRow[]).map(mapComment);
  }

  const all = await attachCommentLikes([...topLevel, ...replies], options.meId);
  const byParent = new Map<string, Comment[]>();
  for (const comment of all) {
    if (!comment.parent_id) continue;
    const list = byParent.get(comment.parent_id) ?? [];
    list.push(comment);
    byParent.set(comment.parent_id, list);
  }

  const items = all
    .filter((comment) => !comment.parent_id)
    .map((comment) => ({ ...comment, replies: byParent.get(comment.id) ?? [] }));

  return {
    items,
    nextCursor: hasMore ? pageRows[pageRows.length - 1]?.created_at ?? null : null,
  };
}

export async function addComment(input: {
  postId: string;
  authorId: string;
  content: string;
  parentId?: string | null;
}): Promise<Comment> {
  const content = input.content.trim();
  if (!content) throw new AppError("validation", "comment_required");

  if (input.parentId) {
    const { data: parent, error: parentError } = await supabase
      .from("comments")
      .select("id, parent_comment_id, post_id")
      .eq("id", input.parentId)
      .maybeSingle();
    if (parentError) throw normalizeError(parentError);
    if (!parent || parent.post_id !== input.postId) {
      throw new AppError("not_found", "parent_comment_missing");
    }
    if (parent.parent_comment_id) throw new AppError("validation", "reply_depth");
  }

  const { data, error } = await supabase
    .from("comments")
    .insert({
      post_id: input.postId,
      user_id: input.authorId,
      parent_comment_id: input.parentId ?? null,
      content,
    })
    .select<string, CommentQueryRow>(COMMENT_SELECT)
    .single();

  if (error) throw normalizeError(error);
  return mapComment(data as CommentQueryRow);
}

export async function updateComment(commentId: string, authorId: string, content: string): Promise<Comment> {
  const trimmed = content.trim();
  if (!trimmed) throw new AppError("validation", "comment_required");

  const { data, error } = await supabase
    .from("comments")
    .update({ content: trimmed })
    .eq("id", commentId)
    .eq("user_id", authorId)
    .select<string, CommentQueryRow>(COMMENT_SELECT)
    .single();

  if (error) throw normalizeError(error);
  return mapComment(data as CommentQueryRow);
}

export async function deleteComment(commentId: string) {
  const { error } = await supabase.from("comments").delete().eq("id", commentId);
  if (error) throw normalizeError(error);
}

export async function setCommentLike(meId: string, commentId: string, liked: boolean) {
  if (liked) {
    const { error } = await supabase
      .from("comment_likes")
      .delete()
      .eq("user_id", meId)
      .eq("comment_id", commentId);
    if (error) throw normalizeError(error);
  } else {
    const { error } = await supabase
      .from("comment_likes")
      .insert({ user_id: meId, comment_id: commentId });
    if (error) throw normalizeError(error);
  }
  return !liked;
}
