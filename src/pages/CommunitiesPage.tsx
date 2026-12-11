import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, SearchX, Users } from "lucide-react";
import type { Community } from "@/types/models";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useInfiniteItems } from "@/hooks/useInfiniteItems";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";
import { getCommunities } from "@/services/communities.service";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchInput } from "@/components/ui/SearchInput";
import { Tabs } from "@/components/ui/Tabs";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { CardSkeleton } from "@/components/ui/LoadingSkeleton";
import { CommunityCard } from "@/components/shared/CommunityCard";
import { CommunityJoinButton } from "@/features/communities/CommunityJoinButton";
import { CommunityFormModal } from "@/features/communities/CommunityFormModal";

type Filter = "all" | "joined";

export function CommunitiesPage() {
  const { profile } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const debouncedSearch = useDebouncedValue(search, 350);
  const sentinelRef = useRef<HTMLDivElement>(null);
  useDocumentTitle(t("community.title"));

  const communities = useInfiniteItems<Community>(
    (cursor) =>
      profile
        ? getCommunities({
            meId: profile.id,
            search: debouncedSearch,
            onlyJoined: filter === "joined",
            cursor,
          })
        : Promise.resolve({ items: [], nextCursor: null }),
    `${profile?.id ?? "anon"}:${filter}:${debouncedSearch}`,
  );

  useInfiniteScroll(
    sentinelRef,
    () => void communities.loadMore(),
    communities.hasMore && !communities.loadingMore,
  );

  const isEmpty = !communities.loading && !communities.error && communities.items.length === 0;

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow={t("app.tagline")}
        title={t("community.title")}
        description={t("community.subtitle")}
        action={
          <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
            {t("community.create")}
          </Button>
        }
      />

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder={t("community.searchPlaceholder")}
        ariaLabel={t("community.searchPlaceholder")}
      />

      <Tabs
        ariaLabel={t("community.title")}
        value={filter}
        onChange={setFilter}
        items={[
          { value: "all", label: t("community.filterAll") },
          { value: "joined", label: t("community.filterJoined") },
        ]}
      />

      {communities.loading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <CardSkeleton key={index} />
          ))}
        </div>
      ) : communities.error ? (
        <ErrorState error={communities.error} onRetry={() => void communities.refresh()} />
      ) : isEmpty ? (
        <div className="surface">
          <EmptyState
            icon={filter === "joined" ? <Users className="h-5 w-5" /> : <SearchX className="h-5 w-5" />}
            title={
              debouncedSearch
                ? t("explore.noResults")
                : filter === "joined"
                  ? t("community.noJoined")
                  : t("community.emptyTitle")
            }
            description={
              debouncedSearch
                ? t("explore.noResultsBody")
                : filter === "joined"
                  ? t("community.noJoinedBody")
                  : t("community.emptyBody")
            }
            action={
              filter === "all" ? (
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<Plus className="h-4 w-4" />}
                  onClick={() => setCreateOpen(true)}
                >
                  {t("community.create")}
                </Button>
              ) : (
                <Button size="sm" variant="secondary" onClick={() => setFilter("all")}>
                  {t("community.discover")}
                </Button>
              )
            }
          />
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            {communities.items.map((community) => (
              <CommunityCard
                key={community.id}
                community={community}
                action={
                  <CommunityJoinButton
                    community={community}
                    onChange={(next) =>
                      communities.updateItem((item) => item.id === next.id, () => next)
                    }
                  />
                }
              />
            ))}
          </div>

          <div ref={sentinelRef} aria-hidden="true" className="h-1" />

          {communities.moreError && (
            <ErrorState compact error={communities.moreError} onRetry={() => void communities.loadMore()} />
          )}

          {communities.hasMore && (
            <div className="flex justify-center pb-4">
              <Button
                variant="secondary"
                size="sm"
                loading={communities.loadingMore}
                onClick={() => void communities.loadMore()}
              >
                {t("common.loadMore")}
              </Button>
            </div>
          )}

          {!communities.hasMore && communities.items.length > 0 && (
            <p className="py-2 text-center text-xs font-semibold text-subtle">{t("common.endOfFeed")}</p>
          )}
        </div>
      )}

      <CommunityFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSaved={(community) => navigate(`/c/${community.slug}`)}
      />
    </div>
  );
}
