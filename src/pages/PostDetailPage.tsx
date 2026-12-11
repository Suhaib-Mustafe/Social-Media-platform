import { useRef, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, MessageSquareOff, Send } from "lucide-react";
import type { Comment, Post } from "@/types/models";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useInfiniteItems } from "@/hooks/useInfiniteItems";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";
import { getPostById } from "@/services/posts.service";
import { addComment, getComments } from "@/services/comments.service";
import { normalizeError } from "@/lib/errors";
import { commentSchema } from "@/lib/validation";
import { PostCard } from "@/components/shared/PostCard";
import { CommentCard } from "@/components/shared/CommentCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { FeedSkeleton, ListSkeleton } from "@/components/ui/LoadingSkeleton";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Input";
import { Tabs } from "@/components/ui/Tabs";
import { useToast } from "@/components/ui/ToastProvider";
import { FullPageLoader } from "@/components/ui/Spinner";

type CommentSort = "oldest" | "newest";

export function PostDetailPage() {
  const { postId = "" } = useParams();
  const { profile } = useAuth();
  const { t } = useI18n();
  const { toast } = useToast();
  const [sort, setSort] = useState<CommentSort>("oldest");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const postResult = useAsyncData<Post | null>(
    () => (profile ? getPostById(postId, profile.id) : Promise.resolve(null)),
    [postId, profile?.id],
  );
  const post = postResult.data ?? null;
  useDocumentTitle(post ? `${post.author.full_name}` : t("post.detailTitle"));

  const comments = useInfiniteItems<Comment>(
    (cursor) =>
      profile
        ? getComments({ postId, meId: profile.id, sort, cursor })
        : Promise.resolve({ items: [], nextCursor: null }),
    `${postId}:${sort}`,
  );
  useInfiniteScroll(sentinelRef, () => void comments.loadMore(), comments.hasMore && !comments.loadingMore);

  function patchPost(patch: Partial<Post>) {
    postResult.setData((current) => (current ? { ...current, ...patch } : current));
  }

  function adjustCommentCount(delta: number) {
    patchPost({ comment_count: Math.max(0, (post?.comment_count ?? 0) + delta) });
  }

  async function submitComment(event: FormEvent) {
    event.preventDefault();
    if (!profile || !post) return;
    const parsed = commentSchema.safeParse({ content: draft });
    if (!parsed.success) {
      setDraftError(t(parsed.error.issues[0].message as Parameters<typeof t>[0]));
      return;
    }
    setSending(true);
    setDraftError(null);
    try {
      const created = await addComment({ postId: post.id, authorId: profile.id, content: parsed.data.content });
      comments.prependItem(created);
      adjustCommentCount(1);
      setDraft("");
      toast({ title: t("comment.added"), variant: "success" });
    } catch (error) {
      const normalized = normalizeError(error);
      setDraftError(t(`error.${normalized.code}` as Parameters<typeof t>[0]));
    } finally {
      setSending(false);
    }
  }

  async function replyTo(parentId: string, content: string) {
    if (!profile) return;
    const created = await addComment({ postId, authorId: profile.id, content, parentId });
    comments.updateItem(
      (item) => item.id === parentId,
      (item) => ({ ...item, replies: [...item.replies, created] }),
    );
    adjustCommentCount(1);
  }

  function updateComment(updated: Comment) {
    comments.updateItem(
      (item) => item.id === updated.id,
      () => updated,
    );
    comments.updateItem(
      (item) => item.id === updated.parent_id,
      (item) => ({ ...item, replies: item.replies.map((reply) => (reply.id === updated.id ? updated : reply)) }),
    );
  }

  function removeComment(commentId: string) {
    let removed = 1;
    comments.items.forEach((item) => {
      if (item.id === commentId) removed += item.replies.length;
      if (item.replies.some((reply) => reply.id === commentId)) removed = 1;
    });
    comments.removeItem((item) => item.id === commentId);
    comments.updateItem(
      (item) => item.replies.some((reply) => reply.id === commentId),
      (item) => ({ ...item, replies: item.replies.filter((reply) => reply.id !== commentId) }),
    );
    adjustCommentCount(-removed);
  }

  if (postResult.loading) {
    return (
      <div className="space-y-4">
        <FullPageLoader label={t("common.loading")} />
        <FeedSkeleton count={1} />
      </div>
    );
  }

  if (postResult.error) {
    return <ErrorState error={postResult.error} onRetry={postResult.reload} />;
  }

  if (!post) {
    return (
      <div className="surface">
        <EmptyState
          icon={<ArrowLeft className="h-5 w-5" />}
          title={t("post.notFound")}
          description={t("post.notFoundBody")}
          action={
            <Link to="/">
              <Button variant="secondary" size="sm">{t("post.backToFeed")}</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-muted transition hover:text-brand-950"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {t("post.backToFeed")}
      </Link>

      <PostCard
        post={post}
        detail
        onChanged={(_id, patch) => patchPost(patch)}
        onDeleted={() => postResult.setData(null)}
      />

      <section className="surface p-4 sm:p-5" aria-labelledby="comments-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="comments-heading" className="text-base font-extrabold tracking-[-0.02em] text-brand-950">
            {t("post.commentsSection")}
          </h2>
          <Tabs
            ariaLabel={t("comment.title")}
            value={sort}
            onChange={setSort}
            items={[
              { value: "oldest", label: t("comment.oldest") },
              { value: "newest", label: t("comment.newest") },
            ]}
          />
        </div>

        {post.comments_enabled ? (
          <form onSubmit={submitComment} className="mt-4">
            <Textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={t("comment.placeholder")}
              aria-label={t("comment.add")}
              rows={3}
              maxLength={1000}
              error={draftError ?? undefined}
            />
            <div className="mt-2 flex items-center justify-between">
              <span className="text-[0.6875rem] font-semibold text-subtle">{draft.length}/1000</span>
              <Button
                type="submit"
                size="sm"
                loading={sending}
                disabled={!draft.trim()}
                icon={<Send className="h-3.5 w-3.5" />}
              >
                {sending ? t("comment.posting") : t("comment.post")}
              </Button>
            </div>
          </form>
        ) : (
          <div className="mt-4 flex items-start gap-2 rounded-xl bg-cream/70 px-3.5 py-3 text-xs text-muted">
            <MessageSquareOff className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-bold text-brand-950">{t("post.commentsOff")}</p>
              <p className="mt-0.5">{t("post.commentsOffHint")}</p>
            </div>
          </div>
        )}

        <div className="mt-4 divide-y divide-line/70">
          {comments.loading ? (
            <ListSkeleton rows={4} />
          ) : comments.error ? (
            <ErrorState compact error={comments.error} onRetry={() => void comments.refresh()} />
          ) : comments.items.length === 0 ? (
            <EmptyState
              compact
              icon={<Send className="h-5 w-5" />}
              title={t("comment.empty")}
              description={t("comment.emptyBody")}
            />
          ) : (
            comments.items.map((comment) => (
              <CommentCard
                key={comment.id}
                comment={comment}
                postId={postId}
                postAuthorId={post.author_id}
                onDeleted={removeComment}
                onUpdated={updateComment}
                onReplyAdded={replyTo}
                commentsEnabled={post.comments_enabled}
              />
            ))
          )}
        </div>

        <div ref={sentinelRef} aria-hidden="true" className="h-1" />

        {comments.moreError && (
          <ErrorState compact error={comments.moreError} onRetry={() => void comments.loadMore()} />
        )}

        {comments.hasMore && (
          <div className="mt-4 flex justify-center">
            <Button variant="secondary" size="sm" loading={comments.loadingMore} onClick={() => void comments.loadMore()}>
              {t("comment.loadMore")}
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
