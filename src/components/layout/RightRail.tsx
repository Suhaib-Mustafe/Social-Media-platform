import { Link } from "react-router-dom";
import { ArrowUpRight, Hash, UserPlus, Users } from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { useAsyncData } from "@/hooks/useAsyncData";
import { getSuggestedUsers } from "@/services/profiles.service";
import { getSuggestedCommunities } from "@/services/communities.service";
import { getRecentHashtags } from "@/services/search.service";
import { Avatar } from "@/components/ui/Avatar";
import { FollowButton } from "@/features/relationships/FollowButton";
import { CardSkeleton, Skeleton } from "@/components/ui/LoadingSkeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatNumber } from "@/lib/format";

function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="surface overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
        <h2 className="text-[0.6875rem] font-extrabold uppercase tracking-[0.13em] text-brand-700">
          {title}
        </h2>
        {action}
      </div>
      <div className="p-3">{children}</div>
    </section>
  );
}

export function RightRail() {
  const { profile } = useAuth();
  const { t, language } = useI18n();

  const people = useAsyncData(
    () => (profile ? getSuggestedUsers(profile.id, 4) : Promise.resolve([])),
    [profile?.id],
  );
  const communities = useAsyncData(
    () => (profile ? getSuggestedCommunities(profile.id, 3) : Promise.resolve([])),
    [profile?.id],
  );
  const hashtags = useAsyncData(() => getRecentHashtags(5), []);

  if (!profile) return null;

  return (
    <aside className="sticky top-[4.5rem] hidden h-[calc(100dvh-4.5rem)] w-[320px] shrink-0 space-y-4 overflow-y-auto pb-8 pt-4 xl:block">
      <section className="surface p-4">
        <Link to={`/u/${profile.username}`} className="flex items-center gap-3">
          <Avatar
            src={profile.avatar_url}
            name={profile.full_name}
            username={profile.username}
            size="md"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-extrabold text-brand-950">{profile.full_name}</p>
            <p className="truncate text-xs text-muted">@{profile.username}</p>
          </div>
          <ArrowUpRight className="h-4 w-4 text-subtle" />
        </Link>
        <Link
          to={`/u/${profile.username}`}
          className="mt-3 block rounded-lg bg-cream/70 px-3 py-2 text-center text-xs font-bold text-brand-800 transition hover:bg-sage-soft"
        >
          {t("profile.tabAbout")}
        </Link>
      </section>

      <Section
        title={t("explore.suggestedPeople")}
        action={
          <Link to="/explore" className="text-[0.625rem] font-bold text-brand-700 hover:underline">
            {t("common.seeAll")}
          </Link>
        }
      >
        {people.loading ? (
          <div className="space-y-2 px-1 py-1">
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
          </div>
        ) : people.data && people.data.length > 0 ? (
          <div className="divide-y divide-line/70">
            {people.data.map((user) => (
              <div key={user.id} className="flex items-center gap-2.5 py-2 first:pt-1 last:pb-1">
                <Link to={`/u/${user.username}`} className="shrink-0">
                  <Avatar
                    src={user.avatar_url}
                    name={user.full_name}
                    username={user.username}
                    size="sm"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/u/${user.username}`}
                    className="block truncate text-xs font-extrabold text-brand-950 hover:underline"
                  >
                    {user.full_name}
                  </Link>
                  <p className="truncate text-[0.6875rem] text-muted">@{user.username}</p>
                </div>
                <FollowButton
                  targetId={user.id}
                  targetUsername={user.username}
                  targetIsPrivate={Boolean(user.is_private)}
                />
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            compact
            icon={<UserPlus className="h-5 w-5" />}
            title={t("explore.noResults")}
          />
        )}
      </Section>

      <Section
        title={t("explore.suggestedCommunities")}
        action={
          <Link to="/communities" className="text-[0.625rem] font-bold text-brand-700 hover:underline">
            {t("common.seeAll")}
          </Link>
        }
      >
        {communities.loading ? (
          <CardSkeleton />
        ) : communities.data && communities.data.length > 0 ? (
          <div className="space-y-1">
            {communities.data.map((community) => (
              <Link
                key={community.id}
                to={`/c/${community.slug}`}
                className="flex items-center gap-2.5 rounded-lg p-1.5 transition hover:bg-cream/70"
              >
                <Avatar
                  src={community.avatar_url}
                  name={community.name}
                  size="sm"
                  className="rounded-lg"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-extrabold text-brand-950">{community.name}</p>
                  <p className="text-[0.6875rem] text-muted">
                    {t("community.membersCount", {
                      count: formatNumber(community.member_count, language),
                    })}
                  </p>
                </div>
                <Users className="h-3.5 w-3.5 text-subtle" />
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState compact icon={<Users className="h-5 w-5" />} title={t("community.emptyTitle")} />
        )}
      </Section>

      <Section title={t("explore.hashtagTitle")}>
        {hashtags.loading ? (
          <Skeleton className="h-16" />
        ) : hashtags.data && hashtags.data.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {hashtags.data.map((tag) => (
              <Link
                key={tag.id}
                to={`/search?q=${encodeURIComponent(`#${tag.tag}`)}&type=posts`}
                className="inline-flex items-center gap-1 rounded-full bg-cream px-2.5 py-1.5 text-[0.6875rem] font-bold text-brand-800 transition hover:bg-sage-soft"
              >
                <Hash className="h-3 w-3" />
                {tag.tag}
              </Link>
            ))}
          </div>
        ) : (
          <p className="px-1 py-2 text-xs text-muted">{t("explore.hashtagBody")}</p>
        )}
      </Section>

      <footer className="px-2 pb-2 text-[0.625rem] leading-relaxed text-subtle">
        © 2026 WADAAG · {t("app.tagline")}
        <br />
        {t("common.language")}: {language === "so" ? t("common.somali") : t("common.english")}
      </footer>
    </aside>
  );
}
