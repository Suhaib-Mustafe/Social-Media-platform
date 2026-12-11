import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Globe2, Lock, MessageSquareOff, Send, Trash2, Users } from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { postSchema, type PostValues } from "@/lib/validation";
import { createPost, POST_CREATED_EVENT } from "@/services/posts.service";
import { getCommunities } from "@/services/communities.service";
import { normalizeError } from "@/lib/errors";
import type { Community, Post } from "@/types/models";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { Textarea } from "@/components/ui/Input";
import { Switch } from "@/components/ui/Switch";
import { MediaUploader } from "@/components/shared/MediaUploader";
import { cn } from "@/lib/cn";

const DRAFT_KEY = "wadaag.post-draft";

interface Draft {
  content?: string;
  visibility?: PostValues["visibility"];
  communityId?: string | null;
  commentsEnabled?: boolean;
}

interface CreatePostModalProps {
  open: boolean;
  onClose: () => void;
  defaultCommunityId?: string;
}

export function CreatePostModal({ open, onClose, defaultCommunityId }: CreatePostModalProps) {
  const { profile } = useAuth();
  const { t } = useI18n();
  const { toast } = useToast();
  const [files, setFiles] = useState<File[]>([]);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [loadingCommunities, setLoadingCommunities] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number } | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const defaults = useMemo<PostValues>(() => {
    const baseVisibility: PostValues["visibility"] = profile?.is_private ? "followers" : "public";
    return {
      content: "",
      visibility: defaultCommunityId ? "community" : baseVisibility,
      communityId: defaultCommunityId ?? null,
      commentsEnabled: true,
    };
  }, [defaultCommunityId, profile?.is_private]);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    getValues,
    formState: { errors },
  } = useForm<PostValues>({
    resolver: zodResolver(postSchema),
    defaultValues: defaults,
  });

  const visibility = useWatch({ control, name: "visibility" });
  const commentsEnabled = useWatch({ control, name: "commentsEnabled" });
  const content = useWatch({ control, name: "content" }) ?? "";
  const communityId = useWatch({ control, name: "communityId" });

  useEffect(() => {
    if (!open) return;
    setFiles([]);
    setSubmitError(null);
    setUploadProgress(null);

    let draft: Draft | null = null;
    try {
      draft = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null") as Draft | null;
    } catch {
      draft = null;
    }

    reset({
      ...defaults,
      ...(draft ?? {}),
      visibility:
        draft?.visibility === "public" && profile?.is_private
          ? "followers"
          : draft?.visibility ?? defaults.visibility,
      communityId: draft?.communityId ?? defaults.communityId,
    });
    if (draft?.content?.trim()) {
      toast({ title: t("post.draftRestored"), variant: "info" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaults, reset]);

  useEffect(() => {
    if (!open || !profile) return;
    let cancelled = false;
    setLoadingCommunities(true);
    getCommunities({ meId: profile.id, onlyJoined: true })
      .then((result) => {
        if (!cancelled) setCommunities(result.items);
      })
      .catch(() => {
        if (!cancelled) setCommunities([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingCommunities(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, profile]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      const values = getValues();
      if (!values.content?.trim() && !communityId) {
        localStorage.removeItem(DRAFT_KEY);
        return;
      }
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          content: values.content,
          visibility: values.visibility,
          communityId: values.communityId,
          commentsEnabled: values.commentsEnabled,
        } satisfies Draft),
      );
    }, 700);
    return () => window.clearTimeout(timer);
  }, [open, content, visibility, commentsEnabled, communityId, getValues]);

  function closeAndKeepDraft() {
    const values = getValues();
    if (values.content?.trim()) {
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          content: values.content,
          visibility: values.visibility,
          communityId: values.communityId,
          commentsEnabled: values.commentsEnabled,
        } satisfies Draft),
      );
    }
    onClose();
  }

  function discardDraft() {
    localStorage.removeItem(DRAFT_KEY);
    reset({
      ...defaults,
      content: "",
    });
    setFiles([]);
    toast({ title: t("post.draftDiscarded"), variant: "success" });
  }

  async function onSubmit(values: PostValues) {
    if (!profile) return;
    if (!values.content.trim() && files.length === 0) {
      setSubmitError(t("post.emptyPost"));
      return;
    }
    if (values.visibility === "community" && !values.communityId) {
      setSubmitError(t("post.communityRequired"));
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    setUploadProgress(files.length > 0 ? { done: 0, total: files.length } : null);

    try {
      const post = await createPost(
        {
          authorId: profile.id,
          content: values.content,
          visibility: values.visibility,
          communityId: values.communityId ?? null,
          commentsEnabled: values.commentsEnabled,
          files,
          authorIsPrivate: profile.is_private,
        },
        (done, total) => setUploadProgress({ done, total }),
      );

      localStorage.removeItem(DRAFT_KEY);
      window.dispatchEvent(new CustomEvent<Post>(POST_CREATED_EVENT, { detail: post }));
      toast({ title: t("post.posted"), variant: "success" });
      reset(defaults);
      setFiles([]);
      onClose();
    } catch (error) {
      const normalized = normalizeError(error);
      setSubmitError(t(`error.${normalized.code}` as Parameters<typeof t>[0]));
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  }

  if (!profile) return null;

  const joinableCommunities = communities;
  const hasCommunities = joinableCommunities.length > 0;

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!submitting) closeAndKeepDraft();
      }}
      title={t("post.createTitle")}
      description={t("post.createSubtitle")}
      size="lg"
      footer={
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={discardDraft}
            disabled={submitting || (!content.trim() && files.length === 0)}
            className="inline-flex items-center gap-1.5 self-start rounded-full px-2 py-1 text-xs font-bold text-muted transition hover:text-danger disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t("post.discardDraft")}
          </button>
          <div className="flex gap-2 sm:justify-end">
            <Button variant="secondary" onClick={closeAndKeepDraft} disabled={submitting} fullWidth>
              {t("common.cancel")}
            </Button>
            <Button
              onClick={handleSubmit(onSubmit)}
              loading={submitting}
              icon={<Send className="h-4 w-4" />}
              fullWidth
            >
              {submitting ? t("post.posting") : t("post.post")}
            </Button>
          </div>
        </div>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="flex items-start gap-3">
          <Avatar
            src={profile.avatar_url}
            name={profile.full_name}
            username={profile.username}
            size="md"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-extrabold text-brand-950">{profile.full_name}</p>
            <p className="text-xs text-muted">@{profile.username}</p>
          </div>
        </div>

        <div>
          <Textarea
            label={t("post.contentLabel")}
            placeholder={t("post.contentPlaceholder")}
            rows={5}
            maxLength={5000}
            autoFocus
            error={errors.content ? t(errors.content.message as Parameters<typeof t>[0]) : undefined}
            {...register("content")}
          />
          <div className="mt-1 flex justify-end text-[0.6875rem] font-semibold text-subtle">
            {content.length}/5000
          </div>
        </div>

        <MediaUploader
          files={files}
          onChange={setFiles}
          onError={(key) => toast({ title: t(key as Parameters<typeof t>[0]), variant: "warning" })}
          disabled={submitting}
        />

        <fieldset>
          <legend className="label">{t("post.visibilityLabel")}</legend>
          <div className="mt-1 grid gap-2 sm:grid-cols-2">
            {!profile.is_private && (
              <label
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition",
                  visibility === "public"
                    ? "border-brand-800 bg-sage-soft/60"
                    : "border-line bg-paper hover:border-line-strong",
                )}
              >
                <input type="radio" value="public" {...register("visibility")} className="mt-1 h-4 w-4 accent-[#0B5F59]" />
                <span>
                  <span className="flex items-center gap-1.5 text-[0.8125rem] font-bold text-brand-950">
                    <Globe2 className="h-3.5 w-3.5 text-brand-700" />
                    {t("post.visibilityPublic")}
                  </span>
                  <span className="mt-0.5 block text-[0.6875rem] leading-relaxed text-muted">
                    {t("post.visibilityPublicHint")}
                  </span>
                </span>
              </label>
            )}

            <label
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition",
                visibility === "followers"
                  ? "border-brand-800 bg-sage-soft/60"
                  : "border-line bg-paper hover:border-line-strong",
              )}
            >
              <input type="radio" value="followers" {...register("visibility")} className="mt-1 h-4 w-4 accent-[#0B5F59]" />
              <span>
                <span className="flex items-center gap-1.5 text-[0.8125rem] font-bold text-brand-950">
                  <Users className="h-3.5 w-3.5 text-brand-700" />
                  {t("post.visibilityFollowers")}
                </span>
                <span className="mt-0.5 block text-[0.6875rem] leading-relaxed text-muted">
                  {t("post.visibilityFollowersHint")}
                </span>
              </span>
            </label>

            {hasCommunities && (
              <label
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition sm:col-span-2",
                  visibility === "community"
                    ? "border-brand-800 bg-sage-soft/60"
                    : "border-line bg-paper hover:border-line-strong",
                )}
              >
                <input type="radio" value="community" {...register("visibility")} className="mt-1 h-4 w-4 accent-[#0B5F59]" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-[0.8125rem] font-bold text-brand-950">
                    <Lock className="h-3.5 w-3.5 text-brand-700" />
                    {t("post.visibilityCommunity")}
                  </span>
                  <span className="mt-0.5 block text-[0.6875rem] leading-relaxed text-muted">
                    {t("post.visibilityCommunityHint")}
                  </span>
                  {visibility === "community" && (
                    <select
                      {...register("communityId", { setValueAs: (value) => value || null })}
                      className="field mt-2 h-10 bg-paper text-xs"
                      aria-label={t("post.selectCommunity")}
                      disabled={loadingCommunities || submitting}
                    >
                      <option value="">{t("post.selectCommunity")}</option>
                      {joinableCommunities.map((community) => (
                        <option key={community.id} value={community.id}>
                          {community.name}
                        </option>
                      ))}
                    </select>
                  )}
                </span>
              </label>
            )}
          </div>
          {profile.is_private && (
            <p className="hint">{t("settings.privateAccountHint")}</p>
          )}
        </fieldset>

        <div className="flex items-center justify-between rounded-xl border border-line bg-cream/50 px-3.5 py-3">
          <div className="flex items-center gap-2 text-[0.8125rem] font-bold text-brand-950">
            <MessageSquareOff className="h-4 w-4 text-muted" />
            {t("post.commentsEnabled")}
          </div>
          <Switch
            checked={Boolean(commentsEnabled)}
            onChange={(checked) => setValue("commentsEnabled", checked)}
            label={t("post.commentsEnabled")}
            hideLabel
          />
        </div>

        {uploadProgress && (
          <div>
            <div className="mb-1 flex justify-between text-[0.6875rem] font-bold text-muted">
              <span>{t("common.uploading")}</span>
              <span>
                {uploadProgress.done}/{uploadProgress.total}
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full bg-brand-800 transition-all duration-300"
                style={{ width: `${Math.max(8, (uploadProgress.done / uploadProgress.total) * 100)}%` }}
              />
            </div>
          </div>
        )}

        {submitError && (
          <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-xs font-semibold text-danger">
            {submitError}
          </p>
        )}

        <p className="text-[0.6875rem] leading-relaxed text-subtle">
          {t("post.commentsEnabledHint")} · {t("post.mediaHint")}
        </p>
      </form>
    </Modal>
  );
}
