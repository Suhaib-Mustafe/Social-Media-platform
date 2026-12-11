import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Hash, Search as SearchIcon, Users, UserRound, X } from "lucide-react";
import type { Community, Hashtag, Post, ProfileSummary } from "@/types/models";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useAsyncData } from "@/hooks/useAsyncData";
import { getOutgoingFollowStatuses } from "@/services/relationships.service";
import {
  searchCommunities,
  searchHashtags,
  searchPeople,
  searchPosts,
  getPostsForHashtag,
} from "@/services/search.service";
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

type SearchTab = "all" | "people" | "posts" | "communities" | "hashtags";
const RECENT_KEY = "wadaag.recent-searches";

function isTab(value: string | null): value is SearchTab {
  return value === "all" || value === "people" || value === "posts" || value === "communities" || value === "hashtags";
}

function loadRecent(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]") as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string").slice(0, 8) : [];
  } catch {
    return [];
  }
}

function usePeopleSearch(query: string) {
  const { profile } = useAuth();
  return useAsyncData(async () => {
    if (!profile || !query.trim()) return { people: [], statuses: new Map() };
    const people = await searchPeople(query, profile.id, 24);
    const statuses = await getOutgoingFollowStatuses(profile.id, people.map((person) => person.id));
    return { people, statuses };
  }, [profile?.id, query]);
}

function usePostsSearch(query: string) {
  const { profile } = useAuth();
  return useAsyncData<Post[]>(async () => {
    if (!profile || !query.trim()) return [];
    return query.trim().startsWith("#")
      ? getPostsForHashtag(query, profile.id, 24)
      : searchPosts(query, profile.id, 24);
  }, [profile?.id, query]);
}

function PeopleResults({ query }: { query: string }) {
  const { t } = useI18n();
  const result = usePeopleSearch(query);
  if (result.loading) return <div className="surface p-4"><ListSkeleton rows={5} /></div>;
  if (result.error) return <ErrorState error={result.error} onRetry={result.reload} />;
  const people = result.data?.people ?? [];
  if (people.length === 0) {
    return <div className="surface"><EmptyState icon={<UserRound className="h-5 w-5" />} title={t("search.emptyPeople")} description={t("search.emptyBody")} /></div>;
  }
  return (
    <div className="surface divide-y divide-line/70 px-4 py-2">
      {people.map((person) => (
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

function PostResults({ query }: { query: string }) {
  const { t } = useI18n();
  const result = usePostsSearch(query);
  if (result.loading) return <FeedSkeleton count={2} />;
  if (result.error) return <ErrorState error={result.error} onRetry={result.reload} />;
  const posts = result.data ?? [];
  if (posts.length === 0) {
    return <div className="surface"><EmptyState icon={<SearchIcon className="h-5 w-5" />} title={t("search.emptyPosts")} description={t("search.emptyBody")} /></div>;
  }
  return (
    <div className="space-y-4">
      {posts.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
    </div>
  );
}

function CommunityResults({ query }: { query: string }) {
  const { profile } = useAuth();
  const { t } = useI18n();
  const result = useAsyncData<Community[]>(
    () => (profile ? searchCommunities(query, profile.id, 24) : Promise.resolve([])),
    [profile?.id, query],
  );
  if (result.loading) return <div className="grid gap-3 sm:grid-cols-2"><CardSkeleton /><CardSkeleton /></div>;
  if (result.error) return <ErrorState error={result.error} onRetry={result.reload} />;
  const communities = result.data ?? [];
  if (communities.length === 0) {
    return <div className="surface"><EmptyState icon={<Users className="h-5 w-5" />} title={t("search.emptyCommunities")} description={t("search.emptyBody")} /></div>;
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {communities.map((community) => (
        <CommunityCard
          key={community.id}
          community={community}
          action={
            <CommunityJoinButton
              community={community}
              onChange={(next) => result.setData((current) => current?.map((item) => (item.id === next.id ? next : item)) ?? current)}
            />
          }
        />
      ))}
    </div>
  );
}

function HashtagResults({ query }: { query: string }) {
  const { t, language } = useI18n();
  const result = useAsyncData<Hashtag[]>(() => searchHashtags(query, 30), [query]);
  if (result.loading) {
    return <div className="grid gap-2 sm:grid-cols-2">{Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-14 rounded-xl" />)}</div>;
  }
  if (result.error) return <ErrorState error={result.error} onRetry={result.reload} />;
  const tags = result.data ?? [];
  if (tags.length === 0) {
    return <div className="surface"><EmptyState icon={<Hash className="h-5 w-5" />} title={t("search.emptyHashtags")} description={t("search.emptyBody")} /></div>;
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

function AllResults({ query }: { query: string }) {
  const { profile } = useAuth();
  const { t } = useI18n();
  const result = useAsyncData(async () => {
    if (!profile || !query.trim()) {
      return { people: [] as ProfileSummary[], posts: [] as Post[], communities: [] as Community[], hashtags: [] as Hashtag[], statuses: new Map() };
    }
    const [people, posts, communities, hashtags] = await Promise.all([
      searchPeople(query, profile.id, 4),
      query.trim().startsWith("#") ? getPostsForHashtag(query, profile.id, 3) : searchPosts(query, profile.id, 3),
      searchCommunities(query, profile.id, 2),
      searchHashtags(query, 8),
    ]);
    const statuses = await getOutgoingFollowStatuses(profile.id, people.map((person) => person.id));
    return { people, posts, communities, hashtags, statuses };
  }, [profile?.id, query]);

  if (result.loading) {
    return (
      <div className="space-y-4">
        <div className="surface p-4"><ListSkeleton rows={3} /></div>
        <FeedSkeleton count={1} />
      </div>
    );
  }
  if (result.error) return <ErrorState error={result.error} onRetry={result.reload} />;
  const data = result.data;
  const total = data ? data.people.length + data.posts.length + data.communities.length + data.hashtags.length : 0;
  if (total === 0) {
    return <div className="surface"><EmptyState icon={<SearchIcon className="h-5 w-5" />} title={t("explore.noResults")} description={t("explore.noResultsBody")} /></div>;
  }

  return (
    <div className="space-y-4">
      {data && data.people.length > 0 && (
        <section>
          <h2 className="mb-2 text-[0.6875rem] font-extrabold uppercase tracking-[0.13em] text-brand-700">{t("search.people")}</h2>
          <div className="surface divide-y divide-line/70 px-4 py-2">
            {data.people.map((person) => (
              <UserCard
                key={person.id}
                user={person}
                action={
                  <FollowButton
                    targetId={person.id}
                    targetUsername={person.username}
                    targetIsPrivate={Boolean(person.is_private)}
                    initialStatus={data.statuses.get(person.id) ?? "none"}
                  />
                }
              />
            ))}
          </div>
        </section>
      )}

      {data && data.posts.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-[0.6875rem] font-extrabold uppercase tracking-[0.13em] text-brand-700">{t("search.posts")}</h2>
          {data.posts.map((post) => <PostCard key={post.id} post={post} />)}
        </section>
      )}

      {data && data.communities.length > 0 && (
        <section>
          <h2 className="mb-2 text-[0.6875rem] font-extrabold uppercase tracking-[0.13em] text-brand-700">{t("search.communities")}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {data.communities.map((community) => <CommunityCard key={community.id} community={community} />)}
          </div>
        </section>
      )}

      {data && data.hashtags.length > 0 && (
        <section>
          <h2 className="mb-2 text-[0.6875rem] font-extrabold uppercase tracking-[0.13em] text-brand-700">{t("search.hashtags")}</h2>
          <div className="flex flex-wrap gap-2">
            {data.hashtags.map((tag) => (
              <Link
                key={tag.id}
                to={`/search?q=${encodeURIComponent(`#${tag.tag}`)}&type=posts`}
                className="inline-flex items-center gap-1 rounded-full border border-line bg-paper px-3 py-1.5 text-xs font-bold text-brand-800 transition hover:border-line-strong hover:bg-cream"
              >
                <Hash className="h-3 w-3" />
                {tag.tag}
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export function SearchPage() {
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const query = params.get("q")?.trim() ?? "";
  const typeParam = params.get("type");
  const tab: SearchTab = isTab(typeParam) ? typeParam : "all";
  const [value, setValue] = useState(query);
  const [recent, setRecent] = useState<string[]>(loadRecent);
  useDocumentTitle(query ? t("search.resultsFor", { query }) : t("search.title"));

  useEffect(() => {
    setValue(query);
  }, [query]);

  function updateParams(nextQuery: string, nextTab: SearchTab) {
    const next = new URLSearchParams();
    if (nextQuery.trim()) next.set("q", nextQuery.trim());
    if (nextTab !== "all") next.set("type", nextTab);
    setParams(next, { replace: true });
  }

  function runSearch(raw: string) {
    const trimmed = raw.trim();
    if (!trimmed) {
      updateParams("", tab);
      return;
    }
    const nextRecent = [trimmed, ...recent.filter((item) => item.toLowerCase() !== trimmed.toLowerCase())].slice(0, 8);
    setRecent(nextRecent);
    localStorage.setItem(RECENT_KEY, JSON.stringify(nextRecent));
    updateParams(trimmed, tab);
  }

  function clearRecent() {
    setRecent([]);
    localStorage.removeItem(RECENT_KEY);
  }

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-[1.65rem] font-extrabold leading-tight tracking-[-0.035em] text-brand-950 sm:text-[1.85rem]">
          {t("search.title")}
        </h1>
        <p className="mt-0.5 text-sm text-muted">
          {query ? t("search.resultsFor", { query }) : t("search.promptBody")}
        </p>
      </header>

      <SearchInput
        value={value}
        onChange={setValue}
        onSubmit={runSearch}
        placeholder={t("common.searchPlaceholder")}
        ariaLabel={t("explore.searchLabel")}
        size="lg"
        autoFocus={!query}
      />

      {query ? (
        <>
          <Tabs
            ariaLabel={t("search.title")}
            value={tab}
            onChange={(next) => updateParams(query, next)}
            className="overflow-x-auto"
            items={[
              { value: "all", label: t("common.all") },
              { value: "people", label: t("search.people") },
              { value: "posts", label: t("search.posts") },
              { value: "communities", label: t("search.communities") },
              { value: "hashtags", label: t("search.hashtags") },
            ]}
          />
          {tab === "all" && <AllResults query={query} />}
          {tab === "people" && <PeopleResults query={query} />}
          {tab === "posts" && <PostResults query={query} />}
          {tab === "communities" && <CommunityResults query={query} />}
          {tab === "hashtags" && <HashtagResults query={query} />}
        </>
      ) : (
        <div className="space-y-5">
          <div className="surface">
            <EmptyState icon={<SearchIcon className="h-5 w-5" />} title={t("search.prompt")} description={t("search.promptBody")} />
          </div>

          {recent.length > 0 && (
            <section>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-[0.6875rem] font-extrabold uppercase tracking-[0.13em] text-brand-700">
                  {t("explore.recentSearches")}
                </h2>
                <Button variant="ghost" size="sm" onClick={clearRecent} icon={<X className="h-3.5 w-3.5" />}>
                  {t("explore.clearRecent")}
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recent.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => {
                      setValue(term);
                      runSearch(term);
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-line bg-paper px-3 py-1.5 text-xs font-bold text-brand-950 transition hover:border-line-strong hover:bg-cream"
                  >
                    <SearchIcon className="h-3 w-3 text-subtle" />
                    {term}
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
