import { ImagePlus, PenLine } from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { Avatar } from "@/components/ui/Avatar";
import { useCreatePost } from "./CreatePostProvider";

export function ComposerPrompt({
  communityId,
  label,
  compact,
}: {
  communityId?: string;
  label?: string;
  compact?: boolean;
}) {
  const { profile } = useAuth();
  const { t } = useI18n();
  const { open } = useCreatePost();

  if (!profile) return null;

  return (
    <section className="surface flex items-center gap-3 p-3.5 sm:p-4">
      <Avatar
        src={profile.avatar_url}
        name={profile.full_name}
        username={profile.username}
        size={compact ? "sm" : "md"}
      />
      <button
        type="button"
        onClick={() => open({ communityId })}
        className="min-h-11 flex-1 rounded-full border border-line bg-cream/60 px-4 text-left text-[0.8125rem] font-semibold text-muted transition hover:border-line-strong hover:bg-cream"
      >
        {label ?? t("feed.composePlaceholder")}
      </button>
      <button
        type="button"
        onClick={() => open({ communityId })}
        aria-label={t("post.addMedia")}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sage-soft text-brand-800 transition hover:bg-sage/40"
      >
        <ImagePlus className="h-[1.15rem] w-[1.15rem]" />
      </button>
      <button
        type="button"
        onClick={() => open({ communityId })}
        aria-label={t("nav.createPost")}
        className="hidden h-10 shrink-0 items-center gap-1.5 rounded-full bg-brand-800 px-4 text-xs font-bold text-white transition hover:bg-brand-950 sm:inline-flex"
      >
        <PenLine className="h-3.5 w-3.5" />
        {t("post.post")}
      </button>
    </section>
  );
}
