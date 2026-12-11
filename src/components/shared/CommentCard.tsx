import { useState } from "react";
import { Link } from "react-router-dom";
import {
  BadgeCheck,
  Flag,
  Heart,
  Link2,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Send,
  Trash2,
} from "lucide-react";
import type { Comment } from "@/types/models";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  Dropdown,
  DropdownDivider,
  DropdownItem,
} from "@/components/ui/Dropdown";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Textarea } from "@/components/ui/Input";
import { PostContent } from "@/components/shared/PostContent";
import { RelativeTime } from "@/components/shared/RelativeTime";
import { ReportModal } from "@/features/moderation/ReportModal";
import { deleteComment, setCommentLike, updateComment } from "@/services/comments.service";
import { normalizeError } from "@/lib/errors";
import { commentSchema } from "@/lib/validation";
import { copyText } from "@/lib/clipboard";
import { cn } from "@/lib/cn";

interface CommentCardProps {
  comment: Comment;
  postId: string;
  postAuthorId: string;
  onDeleted: (commentId: string) => void;
  onUpdated: (comment: Comment) => void;
  onReplyAdded: (parentId: string, content: string) => Promise<void>;
  depth?: number;
  commentsEnabled: boolean;
}

export function CommentCard({
  comment,
  postId,
  postAuthorId,
  onDeleted,
  onUpdated,
  onReplyAdded,
  depth = 0,
  commentsEnabled,
}: CommentCardProps) {
  const { user } = useAuth();
  const { t } = useI18n();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState(comment.content);
  const [savingEdit, setSavingEdit] = useState(false);
  const [replying, setReplying] = useState(false);
  const [replyValue, setReplyValue] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [liked, setLiked] = useState(comment.liked);
  const [likeCount, setLikeCount] = useState(comment.like_count);
  const [liking, setLiking] = useState(false);

  const isAuthor = user?.id === comment.author.id;
  const canModerate = isAuthor || user?.id === postAuthorId;
  const isEdited =
    Math.abs(new Date(comment.updated_at).getTime() - new Date(comment.created_at).getTime()) > 1500;

  async function toggleLike() {
    if (!user || liking) return;
    setLiking(true);
    const previous = { liked, count: likeCount };
    setLiked(!liked);
    setLikeCount(Math.max(0, likeCount + (liked ? -1 : 1)));
    try {
      await setCommentLike(user.id, comment.id, liked);
    } catch (error) {
      setLiked(previous.liked);
      setLikeCount(previous.count);
      const normalized = normalizeError(error);
      toast({
        title: t("comment.likeFailed"),
        description: t(`error.${normalized.code}` as Parameters<typeof t>[0]),
        variant: "error",
      });
    } finally {
      setLiking(false);
    }
  }

  async function saveEdit() {
    if (!user || savingEdit) return;
    const parsed = commentSchema.safeParse({ content: editValue });
    if (!parsed.success) {
      toast({ title: t(parsed.error.issues[0].message as Parameters<typeof t>[0]), variant: "warning" });
      return;
    }
    setSavingEdit(true);
    try {
      const updated = await updateComment(comment.id, user.id, parsed.data.content);
      onUpdated(updated);
      setEditing(false);
      toast({ title: t("comment.edit"), variant: "success" });
    } catch (error) {
      const normalized = normalizeError(error);
      toast({
        title: t("comment.editFailed"),
        description: t(`error.${normalized.code}` as Parameters<typeof t>[0]),
        variant: "error",
      });
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await deleteComment(comment.id);
      toast({ title: t("comment.deleted"), variant: "success" });
      setConfirmDelete(false);
      onDeleted(comment.id);
    } catch (error) {
      const normalized = normalizeError(error);
      toast({
        title: t("comment.deleteFailed"),
        description: t(`error.${normalized.code}` as Parameters<typeof t>[0]),
        variant: "error",
      });
      setDeleting(false);
    }
  }

  async function sendReply(event: React.FormEvent) {
    event.preventDefault();
    const parsed = commentSchema.safeParse({ content: replyValue });
    if (!parsed.success) {
      setReplyError(t(parsed.error.issues[0].message as Parameters<typeof t>[0]));
      return;
    }
    setSendingReply(true);
    setReplyError(null);
    try {
      await onReplyAdded(comment.id, parsed.data.content);
      setReplyValue("");
      setReplying(false);
    } catch (error) {
      const normalized = normalizeError(error);
      setReplyError(t(`error.${normalized.code}` as Parameters<typeof t>[0]));
    } finally {
      setSendingReply(false);
    }
  }

  async function copyCommentLink() {
    const copied = await copyText(`${window.location.origin}/post/${postId}#comment-${comment.id}`);
    toast({ title: copied ? t("common.copied") : t("common.error"), variant: copied ? "success" : "error" });
  }

  return (
    <div id={`comment-${comment.id}`} className={cn(depth > 0 && "ml-8 border-l border-line pl-4 sm:ml-10")}>
      <div className="flex items-start gap-2.5 py-2.5">
        <Link to={`/u/${comment.author.username}`} className="mt-0.5 shrink-0">
          <Avatar
            src={comment.author.avatar_url}
            name={comment.author.full_name}
            username={comment.author.username}
            size="sm"
          />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="rounded-xl bg-cream/80 px-3 py-2">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <Link
                to={`/u/${comment.author.username}`}
                className="text-[0.8125rem] font-extrabold text-brand-950 hover:underline"
              >
                {comment.author.full_name}
              </Link>
              {comment.author.id === postAuthorId && (
                <Badge tone="accent" icon={<BadgeCheck className="h-3 w-3" />}>
                  {t("comment.author")}
                </Badge>
              )}
              <span className="text-[0.6875rem] text-muted">@{comment.author.username}</span>
            </div>

            {editing ? (
              <div className="mt-2">
                <Textarea
                  value={editValue}
                  onChange={(event) => setEditValue(event.target.value)}
                  rows={3}
                  maxLength={1000}
                  aria-label={t("comment.edit")}
                  className="bg-paper"
                />
                <div className="mt-2 flex justify-end gap-2">
                  <Button variant="ghost" size="sm" onClick={() => { setEditing(false); setEditValue(comment.content); }} disabled={savingEdit}>
                    {t("common.cancel")}
                  </Button>
                  <Button size="sm" onClick={saveEdit} loading={savingEdit}>
                    {t("common.save")}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="mt-0.5">
                <PostContent content={comment.content} limit={5000} className="text-[0.8125rem] leading-relaxed" />
              </div>
            )}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-1 text-[0.6875rem] text-muted">
            <button
              type="button"
              onClick={toggleLike}
              disabled={liking}
              aria-pressed={liked}
              aria-label={liked ? t("a11y.unlikeComment") : t("a11y.likeComment")}
              className={cn(
                "flex items-center gap-1 rounded-full px-1.5 py-1 font-bold transition hover:bg-brand-950/5",
                liked && "text-brand-800",
              )}
            >
              <Heart className={cn("h-3.5 w-3.5", liked && "fill-brand-800")} />
              {likeCount > 0 ? likeCount : t("comment.title")}
            </button>
            {depth === 0 && commentsEnabled && (
              <button
                type="button"
                onClick={() => setReplying((value) => !value)}
                className="flex items-center gap-1 rounded-full px-1.5 py-1 font-bold transition hover:bg-brand-950/5 hover:text-brand-950"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                {t("comment.reply")}
              </button>
            )}
            <RelativeTime value={comment.created_at} />
            {isEdited && <span>({t("comment.edited")})</span>}
            {comment.replies.length > 0 && depth === 0 && (
              <span className="font-bold">{comment.replies.length}</span>
            )}
          </div>

          {replying && (
            <form onSubmit={sendReply} className="mt-2">
              <Textarea
                value={replyValue}
                onChange={(event) => setReplyValue(event.target.value)}
                placeholder={t("comment.replyPlaceholder")}
                rows={2}
                maxLength={1000}
                aria-label={t("comment.replyPlaceholder")}
                error={replyError ?? undefined}
                autoFocus
              />
              <div className="mt-2 flex justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={() => setReplying(false)} disabled={sendingReply}>
                  {t("comment.cancelReply")}
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  loading={sendingReply}
                  icon={<Send className="h-3 w-3" />}
                  disabled={!replyValue.trim()}
                >
                  {t("comment.reply")}
                </Button>
              </div>
            </form>
          )}

          {comment.replies.length > 0 && (
            <div className="mt-1">
              {comment.replies.map((reply) => (
                <CommentCard
                  key={reply.id}
                  comment={reply}
                  postId={postId}
                  postAuthorId={postAuthorId}
                  onDeleted={onDeleted}
                  onUpdated={onUpdated}
                  onReplyAdded={onReplyAdded}
                  depth={1}
                  commentsEnabled={false}
                />
              ))}
            </div>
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
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-subtle transition hover:bg-brand-950/5 hover:text-brand-950"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          )}
        >
          {(close) => (
            <>
              <DropdownItem
                icon={<Link2 className="h-3.5 w-3.5" />}
                onSelect={() => { close(); void copyCommentLink(); }}
              >
                {t("common.copyLink")}
              </DropdownItem>
              {isAuthor && (
                <DropdownItem
                  icon={<Pencil className="h-3.5 w-3.5" />}
                  onSelect={() => { close(); setEditing(true); }}
                >
                  {t("common.edit")}
                </DropdownItem>
              )}
              {!isAuthor && (
                <DropdownItem
                  danger
                  icon={<Flag className="h-3.5 w-3.5" />}
                  onSelect={() => { close(); setReportOpen(true); }}
                >
                  {t("comment.report")}
                </DropdownItem>
              )}
              {canModerate && (
                <>
                  <DropdownDivider />
                  <DropdownItem
                    danger
                    icon={<Trash2 className="h-3.5 w-3.5" />}
                    onSelect={() => { close(); setConfirmDelete(true); }}
                  >
                    {t("common.delete")}
                  </DropdownItem>
                </>
              )}
            </>
          )}
        </Dropdown>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        loading={deleting}
        destructive
        title={t("comment.deleteTitle")}
        description={t("comment.deleteBody")}
        confirmLabel={t("common.delete")}
      />

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="comment"
        targetId={comment.id}
        targetName={`@${comment.author.username} · ${comment.content.slice(0, 80)}`}
        title={t("comment.report")}
      />
    </div>
  );
}
