import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Compass, Hash, Search, Users, UserRound } from "lucide-react";
import type { Community, Hashtag, Post } from "@/types/models";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useInfiniteItems } from "@/hooks/useInfiniteItems";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";
import { getSuggestedUsers } from "@/services/profiles.service";
import { getOutgoingFollowStatuses } from "@/services/relationships.service";
import { getCommunities } from "@/services/communities.service";
import { getExplorePosts } from "@/services/posts.service";
import { getRecentHashtags } from "@/services/search.service";
import { SearchInput } from "@/components/ui/SearchInput";
import { Tabs } from "@/components/ui/Tabs";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { ListSkeleton, FeedSkeleton, CardSkeleton, Skeleton } from "@/components/ui/LoadingSkeleton";
import { Button } from "@/components/ui/Button";
import { UserCard } from "@/components/shared/UserCard";
import { PostCard } from "@/components/shared/PostCard";
import { CommunityCard } from "@/components/shared/CommunityCard";
import { FollowButton } from "@/features/relationships/FollowButton";
import { CommunityJoinButton } from "@/features/communities/CommunityJoinButton";
import { formatNumber } from "@/lib/format";

type ExploreTab = "people" | "posts" | "communities" | "hashtags";

function PeopleTab() {
  const { profile } = useAuth();
  const { t } = useI18n();
  const result = useAsyncData(async () => {
    if (!profile) return { people: [], statuses: new Map() };
    const people = await getSuggestedUsers(profile.id, 24);
    const statuses = await getOutgoingFollowStatuses(profile.id, people.map((person) => person.id));
    return { people, statuses };
  }, [profile?.id]);

  if (result.loading) {
    return (
      <div className="surface p-4">
        <ListSkeleton rows={6} />
      </div>
    );
  }
  if (result.error) return <ErrorState error={result.error} onRetry={result.reload} />;
  if (!result.data || result.data.people.length === 0) {
    return (
      <div className="surface">
        <EmptyState icon={<UserRound className="h-5 w-5" />} title={t("explore.noResults")} description={t("explore.noResultsBody")} />
      </div>
    );
  }

  return (
    <div className="surface divide-y divide-line/70 px-4 py-2">
      {result.data.people.map((person) => (
        <UserCard
          key={person.id}
          user={person}
          action={
            <FollowButton
              targetId={person.id}
              targetUsername={person.username}
              targetIsPrivate={Boolean(person.is_private)}
              initialStatus={result.data?.statuses.get(person.id) ?? "none"}
            />
          }
        />
      ))}
    </div>
  );
}

function PostsTab() {
  const { profile } = useAuth();
  const { t } = useI18n();
  const sentinelRef = useRef<HTMLDivElement>(null);
  const feed = useInfiniteItems<Post>(
    (cursor) =>
      profile
        ? getExplorePosts({ meId: profile.id, sort: "latest", cursor })
        : Promise.resolve({ items: [], nextCursor: null }),
    `explore:${profile?.id ?? "anon"}`,
  );
  useInfiniteScroll(sentinelRef, () => void feed.loadMore(), feed.hasMore && !feed.loadingMore);

  if (feed.loading) return <FeedSkeleton />;
  if (feed.error) return <ErrorState error={feed.error} onRetry={() => void feed.refresh()} />;
  if (feed.items.length === 0) {
    return (
      <div className="surface">
        <EmptyState
          icon={<Compass className="h-5 w-5" />}
          title={t("explore.noPublicPosts")}
          description={t("explore.noPublicPostsBody")}
        />
      </div>
    );
  }

  return (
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
      {feed.moreError && <ErrorState compact error={feed.moreError} onRetry={() => void feed.loadMore()} />}
      {feed.hasMore ? (
        <div className="flex justify-center pb-4">
          <Button variant="secondary" size="sm" loading={feed.loadingMore} onClick={() => void feed.loadMore()}>
            {t("explore.loadMore")}
          </Button>
        </div>
      ) : (
        <p className="py-2 text-center text-xs font-semibold text-subtle">{t("common.endOfFeed")}</p>
      )}
    </div>
  );
}

function CommunitiesTab() {
  const { profile } = useAuth();
  const { t } = useI18n();
  const sentinelRef = useRef<HTMLDivElement>(null);
  const result = useInfiniteItems<Community>(
    (cursor) =>
      profile
        ? getCommunities({ meId: profile.id, cursor })
        : Promise.resolve({ items: [], nextCursor: null }),
    `explore-communities:${profile?.id ?? "anon"}`,
  );

  useInfiniteScroll(sentinelRef, () => void result.loadMore(), result.hasMore && !result.loadingMore);

  if (result.loading) {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }
  if (result.error) return <ErrorState error={result.error} onRetry={() => void result.refresh()} />;
  if (result.items.length === 0) {
    return (
      <div className="surface">
        <EmptyState icon={<Users className="h-5 w-5" />} title={t("community.emptyTitle")} description={t("community.emptyBody")} />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {result.items.map((community) => (
          <CommunityCard
            key={community.id}
            community={community}
            action={
              <CommunityJoinButton
                community={community}
                onChange={(next) => {
                  result.updateItem((item) => item.id === next.id, () => next);
                }}
              />
            }
          />
        ))}
      </div>
      <div ref={sentinelRef} aria-hidden="true" className="h-1" />
      {result.hasMore && (
        <div className="flex justify-center pb-4">
          <Button variant="secondary" size="sm" loading={result.loadingMore} onClick={() => void result.loadMore()}>
            {t("common.loadMore")}
          </Button>
        </div>
      )}
    </div>
  );
}

function HashtagsTab() {
  const { t, language } = useI18n();
  const result = useAsyncData(() => getRecentHashtags(30), []);

  if (result.loading) {
    return (
      <div className="grid gap-2 sm:grid-cols-2">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-14 rounded-xl" />
        ))}
      </div>
    );
  }
  if (result.error) return <ErrorState error={result.error} onRetry={result.reload} />;
  const tags: Hashtag[] = result.data ?? [];
  if (tags.length === 0) {
    return (
      <div className="surface">
        <EmptyState icon={<Hash className="h-5 w-5" />} title={t("explore.noResults")} description={t("explore.hashtagBody")} />
      </div>
    );
  }

  return (
    <div className="surface grid gap-2 p-4 sm:grid-cols-2">
      {tags.map((tag) => (
        <Link
          key={tag.id}
          to={`/search?q=${encodeURIComponent(`#${tag.tag}`)}&type=posts`}
          className="flex items-center justify-between gap-2 rounded-xl border border-line px-3.5 py-3 transition hover:border-line-strong hover:bg-cream/60"
        >
          <span className="flex min-w-0 items-center gap-2 text-sm font-extrabold text-brand-950">
            <Hash className="h-4 w-4 shrink-0 text-brand-700" />
            <span className="truncate">{tag.tag}</span>
          </span>
          <span className="shrink-0 text-[0.6875rem] font-bold text-muted">
            {t("search.hashtagCount", { count: formatNumber(tag.post_count, language) })}
          </span>
        </Link>
      ))}
    </div>
  );
}

export function ExplorePage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<ExploreTab>("people");
  useDocumentTitle(t("explore.title"));

  return (
    <div className="space-y-4">
      <header>
        <p className="text-[0.6875rem] font-extrabold uppercase tracking-[0.14em] text-brand-700">
          {t("app.tagline")}
        </p>
        <h1 className="text-[1.65rem] font-extrabold leading-tight tracking-[-0.035em] text-brand-950 sm:text-[1.85rem]">
          {t("explore.title")}
        </h1>
        <p className="mt-0.5 text-sm text-muted">{t("explore.subtitle")}</p>
      </header>

      <SearchInput
        value={query}
        onChange={setQuery}
        onSubmit={(value) => {
          if (value.trim()) navigate(`/search?q=${encodeURIComponent(value.trim())}`);
        }}
        placeholder={t("explore.searchEverything")}
        ariaLabel={t("explore.searchLabel")}
        size="lg"
      />

      <Tabs
        ariaLabel={t("explore.title")}
        value={tab}
        onChange={setTab}
        className="overflow-x-auto"
        items={[
          { value: "people", label: t("explore.people") },
          { value: "posts", label: t("explore.posts") },
          { value: "communities", label: t("explore.communities") },
          { value: "hashtags", label: t("explore.hashtags") },
        ]}
      />

      {tab === "people" && <PeopleTab />}
      {tab === "posts" && <PostsTab />}
      {tab === "communities" && <CommunitiesTab />}
      {tab === "hashtags" && <HashtagsTab />}

      <div className="flex items-center justify-center gap-2 pb-2 text-xs text-subtle">
        <Search className="h-3.5 w-3.5" />
        {t("explore.searchHint")}
      </div>
    </div>
  );
}
