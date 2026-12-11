import { Link } from "react-router-dom";
import { Bookmark, Compass } from "lucide-react";
import type { Post } from "@/types/models";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useAsyncData } from "@/hooks/useAsyncData";
import { getSavedPosts } from "@/services/posts.service";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { FeedSkeleton } from "@/components/ui/LoadingSkeleton";
import { PostCard } from "@/components/shared/PostCard";

export function SavedPage() {
  const { profile } = useAuth();
  const { t } = useI18n();
  useDocumentTitle(t("post.savedTitle"));

  const saved = useAsyncData<Post[]>(
    () => (profile ? getSavedPosts(profile.id) : Promise.resolve([])),
    [profile?.id],
  );

  const posts = saved.data ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow={t("nav.saved")}
        title={t("post.savedTitle")}
        description={t("post.savedEmptyBody")}
      />

      {saved.loading ? (
        <FeedSkeleton count={2} />
      ) : saved.error ? (
        <ErrorState error={saved.error} onRetry={saved.reload} />
      ) : posts.length === 0 ? (
        <div className="surface">
          <EmptyState
            icon={<Bookmark className="h-5 w-5" />}
            title={t("post.savedEmptyTitle")}
            description={t("post.savedEmptyBody")}
            action={
              <Link to="/explore">
                <Button size="sm" variant="secondary" icon={<Compass className="h-4 w-4" />}>
                  {t("explore.title")}
                </Button>
              </Link>
            }
          />
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onDeleted={(id) =>
                saved.setData((current) => (current ?? []).filter((item) => item.id !== id))
              }
              onChanged={(id, patch) => {
                if (patch.saved === false) {
                  saved.setData((current) => (current ?? []).filter((item) => item.id !== id));
                  return;
                }
                saved.setData((current) =>
                  (current ?? []).map((item) => (item.id === id ? { ...item, ...patch } : item)),
                );
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
