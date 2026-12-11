import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bookmark,
  Flag,
  Globe2,
  Heart,
  Link2,
  Lock,
  MessageCircle,
  MoreHorizontal,
  Share2,
  Trash2,
  Users,
} from "lucide-react";
import type { Post } from "@/types/models";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import {
  Dropdown,
  DropdownDivider,
  DropdownItem,
} from "@/components/ui/Dropdown";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { deletePost, setPostLike, setPostSaved } from "@/services/posts.service";
import { normalizeError } from "@/lib/errors";
import { copyText } from "@/lib/clipboard";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { PostContent } from "@/components/shared/PostContent";
import { RelativeTime } from "@/components/shared/RelativeTime";
import { MediaLightbox } from "@/components/shared/MediaLightbox";
import { ReportModal } from "@/features/moderation/ReportModal";

const visibilityMeta = {
  public: { icon: Globe2, key: "post.visibilityPublic" },
  followers: { icon: Users, key: "post.visibilityFollowers" },
  community: { icon: Lock, key: "post.visibilityCommunity" },
} as const;

function PostMediaGallery({ post }: { post: Post }) {
  const [lightbox, setLightbox] = useState<number | null>(null);
  const media = post.media;
  if (media.length === 0) return null;

  const isGrid = media.length > 1;

  return (
    <>
      <div
        className={cn(
          "mt-3 overflow-hidden rounded-xl border border-line bg-brand-950/5",
          media.length === 1 && "max-h-[520px]",
          isGrid && "grid grid-cols-2 gap-0.5",
        )}
      >
        {media.map((item, index) => {
          const className = cn(
            "relative w-full bg-brand-950/5",
            media.length === 1
              ? "max-h-[520px] object-contain"
              : media.length === 3 && index === 0
                ? "row-span-2 aspect-4/5 object-cover"
                : "aspect-square object-cover",
          );
          if (item.media_type === "video") {
            return (
              <video
                key={item.id}
                src={item.url}
                controls
                playsInline
                preload="metadata"
                className={className}
              />
            );
          }
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setLightbox(index)}
              className={cn("group relative block overflow-hidden", media.length === 1 && "flex justify-center")}
              aria-label={`Open image ${index + 1}`}
            >
              <img
                src={item.url}
                alt=""
                loading="lazy"
                className={cn(className, "transition duration-300 group-hover:scale-[1.01]")}
              />
              {media.length > 1 && (
                <span className="absolute inset-0 bg-brand-950/0 transition group-hover:bg-brand-950/5" />
              )}
            </button>
          );
        })}
      </div>
      {lightbox !== null && (
        <MediaLightbox
          items={media}
          index={lightbox}
          onClose={() => setLightbox(null)}
          onIndexChange={setLightbox}
        />
      )}
    </>
  );
}

interface PostCardProps {
  post: Post;
  onDeleted?: (postId: string) => void;
  onChanged?: (postId: string, patch: Partial<Post>) => void;
  detail?: boolean;
}

export function PostCard({ post: initialPost, onDeleted, onChanged, detail }: PostCardProps) {
  const { user } = useAuth();
  const { t, language } = useI18n();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [post, setPost] = useState(initialPost);
  const [liking, setLiking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  useEffect(() => {
    setPost(initialPost);
  }, [initialPost]);

  const isOwner = user?.id === post.author_id;
  const visibility = visibilityMeta[post.visibility];
  const VisibilityIcon = visibility.icon;
  const isEdited =
    Math.abs(new Date(post.updated_at).getTime() - new Date(post.created_at).getTime()) > 1500;

  async function toggleLike() {
    if (!user || liking) return;
    setLiking(true);
    const previous = { liked: post.liked, count: post.like_count };
    const nextLiked = !post.liked;
    const optimistic = {
      ...post,
      liked: nextLiked,
      like_count: Math.max(0, post.like_count + (nextLiked ? 1 : -1)),
    };
    setPost(optimistic);
    onChanged?.(post.id, { liked: optimistic.liked, like_count: optimistic.like_count });

    try {
      await setPostLike(user.id, post.id, post.liked);
    } catch (error) {
      setPost((current) => ({ ...current, liked: previous.liked, like_count: previous.count }));
      onChanged?.(post.id, { liked: previous.liked, like_count: previous.count });
      const normalized = normalizeError(error);
      toast({
        title: t("post.likeFailed"),
        description: t(`error.${normalized.code}` as Parameters<typeof t>[0]),
        variant: "error",
      });
    } finally {
      setLiking(false);
    }
  }

  async function toggleSave() {
    if (!user || saving) return;
    setSaving(true);
    const previous = post.saved;
    const next = !post.saved;
    setPost((current) => ({ ...current, saved: next }));
    onChanged?.(post.id, { saved: next });
    try {
      await setPostSaved(user.id, post.id, previous);
      toast({ title: next ? t("post.saved") : t("post.unsaved"), variant: "success" });
    } catch (error) {
      setPost((current) => ({ ...current, saved: previous }));
      onChanged?.(post.id, { saved: previous });
      const normalized = normalizeError(error);
      toast({
        title: t("post.saveFailed"),
        description: t(`error.${normalized.code}` as Parameters<typeof t>[0]),
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  async function share() {
    const url = `${window.location.origin}/post/${post.id}`;
    const copied = await copyText(url);
    toast({
      title: copied ? t("common.copied") : t("common.error"),
      variant: copied ? "success" : "error",
    });
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await deletePost(post.id);
      toast({ title: t("post.deleted"), variant: "success" });
      setConfirmDelete(false);
      onDeleted?.(post.id);
      if (detail) navigate("/");
    } catch (error) {
      const normalized = normalizeError(error);
      toast({
        title: t("post.deleteFailed"),
        description: t(`error.${normalized.code}` as Parameters<typeof t>[0]),
        variant: "error",
      });
      setDeleting(false);
    }
  }

  return (
    <article
      className="surface px-4 py-4 transition-shadow sm:px-5"
      aria-labelledby={`post-${post.id}-author`}
    >
      <header className="flex items-start gap-3">
        <Link to={`/u/${post.author.username}`} className="shrink-0">
          <Avatar
            src={post.author.avatar_url}
            name={post.author.full_name}
            username={post.author.username}
            size="md"
          />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                <Link
                  id={`post-${post.id}-author`}
                  to={`/u/${post.author.username}`}
                  className="truncate text-sm font-extrabold text-brand-950 hover:underline"
                >
                  {post.author.full_name}
                </Link>
                {post.author.is_private && (
                  <Lock className="h-3 w-3 text-subtle" aria-label={t("profile.privateBadge")} />
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted">
                <Link to={`/u/${post.author.username}`} className="hover:underline">
                  @{post.author.username}
                </Link>
                <span aria-hidden="true">·</span>
                <RelativeTime value={post.created_at} />
                <span aria-hidden="true">·</span>
                <span title={t(visibility.key)}>
                  <VisibilityIcon className="h-3.5 w-3.5" aria-label={t(visibility.key)} />
                </span>
                {isEdited && <span className="text-[0.6875rem]">({t("post.edited")})</span>}
              </div>
              {post.community && (
                <Link
                  to={`/c/${post.community.slug}`}
                  className="mt-1 inline-flex items-center gap-1 text-[0.6875rem] font-bold text-brand-700 hover:underline"
                >
                  <Users className="h-3 w-3" />
                  {t("post.communityPost")} {post.community.name}
                </Link>
              )}
            </div>

            <Dropdown
              align="right"
              label={t("a11y.moreOptions")}
              trigger={({ toggle, open, menuId }) => (
                <button
                  type="button"
                  onClick={toggle}
                  aria-label={t("a11y.moreOptions")}
                  aria-haspopup="menu"
                  aria-expanded={open}
                  aria-controls={open ? menuId : undefined}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-subtle transition hover:bg-brand-950/5 hover:text-brand-950"
                >
                  <MoreHorizontal className="h-4.5 w-4.5" />
                </button>
              )}
            >
              {(close) => (
                <>
                  <DropdownItem
                    icon={<Link2 className="h-3.5 w-3.5" />}
                    onSelect={() => {
                      close();
                      void share();
                    }}
                  >
                    {t("common.copyLink")}
                  </DropdownItem>
                  <DropdownItem
                    icon={<Bookmark className="h-3.5 w-3.5" />}
                    onSelect={() => {
                      close();
                      void toggleSave();
                    }}
                  >
                    {post.saved ? t("post.unsaved") : t("post.saved")}
                  </DropdownItem>
                  {!isOwner && (
                    <>
                      <DropdownDivider />
                      <DropdownItem
                        danger
                        icon={<Flag className="h-3.5 w-3.5" />}
                        onSelect={() => {
                          close();
                          setReportOpen(true);
                        }}
                      >
                        {t("post.report")}
                      </DropdownItem>
                    </>
                  )}
                  {isOwner && (
                    <>
                      <DropdownDivider />
                      <DropdownItem
                        danger
                        icon={<Trash2 className="h-3.5 w-3.5" />}
                        onSelect={() => {
                          close();
                          setConfirmDelete(true);
                        }}
                      >
                        {t("common.delete")}
                      </DropdownItem>
                    </>
                  )}
                </>
              )}
            </Dropdown>
          </div>
        </div>
      </header>

      {post.content && (
        <div className="mt-2.5">
          <PostContent content={post.content} limit={detail ? 5000 : 520} />
        </div>
      )}

      <PostMediaGallery post={post} />

      <footer className="mt-3 flex items-center justify-between border-t border-line pt-2.5">
        <div className="flex items-center gap-0.5 sm:gap-1">
          <button
            type="button"
            onClick={toggleLike}
            aria-label={post.liked ? t("a11y.unlikePost") : t("a11y.likePost")}
            aria-pressed={post.liked}
            disabled={liking}
            className={cn(
              "flex min-h-10 items-center gap-1.5 rounded-full px-2.5 text-xs font-bold transition",
              post.liked ? "text-brand-800" : "text-muted hover:bg-brand-950/5 hover:text-brand-950",
            )}
          >
            <Heart className={cn("h-[1.15rem] w-[1.15rem]", post.liked && "fill-brand-800")} />
            <span>{formatNumber(post.like_count, language)}</span>
          </button>

          <Link
            to={`/post/${post.id}#comments`}
            aria-label={t("a11y.commentOnPost")}
            className="flex min-h-10 items-center gap-1.5 rounded-full px-2.5 text-xs font-bold text-muted transition hover:bg-brand-950/5 hover:text-brand-950"
          >
            <MessageCircle className="h-[1.15rem] w-[1.15rem]" />
            <span>{formatNumber(post.comment_count, language)}</span>
          </Link>

          <button
            type="button"
            onClick={share}
            aria-label={t("a11y.sharePost")}
            className="flex min-h-10 items-center gap-1.5 rounded-full px-2.5 text-xs font-bold text-muted transition hover:bg-brand-950/5 hover:text-brand-950"
          >
            <Share2 className="h-[1.15rem] w-[1.15rem]" />
            <span className="hidden sm:inline">{t("post.share")}</span>
          </button>
        </div>

        <div className="flex items-center gap-1">
          {post.community && (
            <Badge tone="brand" className="hidden sm:inline-flex">
              {post.community.name}
            </Badge>
          )}
          <button
            type="button"
            onClick={toggleSave}
            disabled={saving}
            aria-label={post.saved ? t("a11y.unsavePost") : t("a11y.savePost")}
            aria-pressed={post.saved}
            className={cn(
              "flex h-10 w-10 items-center justify-center rounded-full transition",
              post.saved ? "text-brand-800" : "text-muted hover:bg-brand-950/5 hover:text-brand-950",
            )}
          >
            <Bookmark className={cn("h-[1.15rem] w-[1.15rem]", post.saved && "fill-brand-800")} />
          </button>
        </div>
      </footer>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        loading={deleting}
        destructive
        title={t("post.deleteTitle")}
        description={t("post.deleteBody")}
        confirmLabel={t("common.delete")}
      />

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="post"
        targetId={post.id}
        targetName={`@${post.author.username} · ${post.content.slice(0, 80) || t("common.photo")}`}
        title={t("report.postTitle")}
      />
    </article>
  );
}
