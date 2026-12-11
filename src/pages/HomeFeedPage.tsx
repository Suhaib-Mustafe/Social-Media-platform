import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Compass, Plus, RefreshCw, Sparkles, Users } from "lucide-react";
import type { Post } from "@/types/models";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useInfiniteItems } from "@/hooks/useInfiniteItems";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";
import { getHomeFeed, POST_CREATED_EVENT } from "@/services/posts.service";
import { getSuggestedCommunities } from "@/services/communities.service";
import { PostCard } from "@/components/shared/PostCard";
import { FeedSkeleton } from "@/components/ui/LoadingSkeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Button } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import { Avatar } from "@/components/ui/Avatar";
import { ComposerPrompt } from "@/features/posts/ComposerPrompt";
import { useCreatePost } from "@/features/posts/CreatePostProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { useNavigate } from "react-router-dom";

type Sort = "latest" | "popular";

export function HomeFeedPage() {
  const { profile } = useAuth();
  const { t } = useI18n();
  const { toast } = useToast();
  const { open } = useCreatePost();
  const navigate = useNavigate();
  const [sort, setSort] = useState<Sort>("latest");
  const sentinelRef = useRef<HTMLDivElement>(null);
  useDocumentTitle(t("feed.title"));

  const feed = useInfiniteItems<Post>(
    (cursor) =>
      profile
        ? getHomeFeed({ meId: profile.id, sort, cursor })
        : Promise.resolve({ items: [], nextCursor: null }),
    `${profile?.id ?? "anonymous"}:${sort}`,
  );

  const communities = useAsyncData(
    () => (profile ? getSuggestedCommunities(profile.id, 3) : Promise.resolve([])),
    [profile?.id],
  );

  useEffect(() => {
    function onCreated(event: Event) {
      const post = (event as CustomEvent<Post>).detail;
      if (post) feed.prependItem(post);
    }
    window.addEventListener(POST_CREATED_EVENT, onCreated);
    return () => window.removeEventListener(POST_CREATED_EVENT, onCreated);
  }, [feed]);

  useInfiniteScroll(sentinelRef, () => void feed.loadMore(), feed.hasMore && !feed.loadingMore);

  if (!profile) return null;

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[0.6875rem] font-extrabold uppercase tracking-[0.14em] text-brand-700">
            {t("feed.yourFeed")}
          </p>
          <h1 className="text-[1.65rem] font-extrabold leading-tight tracking-[-0.035em] text-brand-950 sm:text-[1.85rem]">
            {t("feed.title")}
          </h1>
          <p className="mt-0.5 text-sm text-muted">{t("feed.subtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void feed.refresh()}
            disabled={feed.refreshing}
            aria-label={t("common.refresh")}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-paper text-muted transition hover:border-line-strong hover:text-brand-950 disabled:opacity-50"
          >
            <RefreshCw className={feed.refreshing ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
          </button>
          <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => open()}>
            {t("nav.createPost")}
          </Button>
        </div>
      </header>

      <ComposerPrompt />

      <Tabs
        ariaLabel={t("feed.yourFeed")}
        value={sort}
        onChange={(value) => setSort(value)}
        items={[
          { value: "latest", label: t("feed.latest") },
          { value: "popular", label: t("feed.popular") },
        ]}
      />

      {feed.loading ? (
        <FeedSkeleton />
      ) : feed.error ? (
        <ErrorState error={feed.error} onRetry={() => void feed.refresh()} title={t("feed.errorTitle")} />
      ) : feed.items.length === 0 ? (
        <div className="space-y-4">
          <div className="surface">
            <EmptyState
              icon={<Sparkles className="h-5 w-5" />}
              title={t("feed.emptyTitle")}
              description={t("feed.emptyBody")}
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Button size="sm" icon={<Compass className="h-4 w-4" />} onClick={() => navigate("/explore")}>
                    {t("feed.findPeople")}
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Users className="h-4 w-4" />}
                    onClick={() => navigate("/communities")}
                  >
                    {t("feed.joinCommunities")}
                  </Button>
                  <Button size="sm" variant="soft" icon={<Plus className="h-4 w-4" />} onClick={() => open()}>
                    {t("feed.startPosting")}
                  </Button>
                </div>
              }
            />
          </div>

          {communities.data && communities.data.length > 0 && (
            <section className="surface p-4">
              <h2 className="mb-2 text-[0.6875rem] font-extrabold uppercase tracking-[0.13em] text-brand-700">
                {t("explore.suggestedCommunities")}
              </h2>
              <div className="divide-y divide-line/70">
                {communities.data.map((community) => (
                  <Link
                    key={community.id}
                    to={`/c/${community.slug}`}
                    className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <Avatar
                      src={community.avatar_url}
                      name={community.name}
                      size="sm"
                      className="rounded-lg"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.8125rem] font-extrabold text-brand-950">
                        {community.name}
                      </p>
                      <p className="truncate text-[0.6875rem] text-muted">
                        {community.description || t("community.subtitle")}
                      </p>
                    </div>
                    <Users className="h-4 w-4 text-subtle" />
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {feed.items.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onDeleted={(id) => feed.removeItem((item) => item.id === id)}
              onChanged={(id, patch) => feed.updateItem((item) => item.id === id, (item) => ({ ...item, ...patch }))}
            />
          ))}

          <div ref={sentinelRef} aria-hidden="true" className="h-1" />

          {feed.moreError && (
            <ErrorState compact error={feed.moreError} onRetry={() => void feed.loadMore()} />
          )}

          {!feed.hasMore && (
            <p className="py-3 text-center text-xs font-semibold text-subtle">{t("common.endOfFeed")}</p>
          )}

          {feed.hasMore && (
            <div className="flex justify-center pb-4">
              <Button
                variant="secondary"
                size="sm"
                loading={feed.loadingMore}
                onClick={() => {
                  void feed.loadMore();
                  toast({ title: t("feed.loadingMore"), variant: "info", duration: 1200 });
                }}
              >
                {t("common.loadMore")}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
