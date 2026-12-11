import { useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  CalendarDays,
  Copy,
  Globe2,
  Lock,
  MoreHorizontal,
  PenLine,
  Plus,
  Settings,
  Shield,
  Users,
  UserX,
} from "lucide-react";
import type { Community, CommunityMember, FeedSort, Post, Profile } from "@/types/models";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useInfiniteItems } from "@/hooks/useInfiniteItems";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";
import { useToast } from "@/components/ui/ToastProvider";
import {
  deleteCommunity,
  getCommunityBySlug,
  getCommunityMembers,
} from "@/services/communities.service";
import { getCommunityFeed } from "@/services/posts.service";
import { getProfileById } from "@/services/profiles.service";
import { normalizeError } from "@/lib/errors";
import { copyText } from "@/lib/clipboard";
import { formatDate, formatNumber } from "@/lib/format";
import { CommunityJoinButton, LeaveCommunityButton } from "@/features/communities/CommunityJoinButton";
import { CommunityFormModal } from "@/features/communities/CommunityFormModal";
import { CommunityManagerModal } from "@/features/communities/CommunityManagerModal";
import { useCreatePost } from "@/features/posts/CreatePostProvider";
import { ComposerPrompt } from "@/features/posts/ComposerPrompt";
import { ReportModal } from "@/features/moderation/ReportModal";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { FeedSkeleton, ListSkeleton } from "@/components/ui/LoadingSkeleton";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Dropdown, DropdownDivider, DropdownItem } from "@/components/ui/Dropdown";
import { PostCard } from "@/components/shared/PostCard";

type CommunityTab = "posts" | "about" | "members";

function MembersTab({ community }: { community: Community }) {
  const { profile } = useAuth();
  const { t } = useI18n();
  const [manageOpen, setManageOpen] = useState(false);
  const canManage = community.role === "owner" || community.role === "moderator";

  const members = useAsyncData<CommunityMember[]>(
    () => getCommunityMembers({ communityId: community.id, status: "active" }),
    [community.id],
  );

  return (
    <section className="surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-extrabold tracking-[-0.02em] text-brand-950">
          {t("community.memberList")}
        </h2>
        {canManage && (
          <Button
            variant="secondary"
            size="sm"
            icon={<Settings className="h-3.5 w-3.5" />}
            onClick={() => setManageOpen(true)}
          >
            {t("community.manage")}
          </Button>
        )}
      </div>

      <div className="mt-3">
        {members.loading ? (
          <ListSkeleton rows={5} />
        ) : members.error ? (
          <ErrorState compact error={members.error} onRetry={members.reload} />
        ) : !members.data || members.data.length === 0 ? (
          <EmptyState compact icon={<Users className="h-5 w-5" />} title={t("community.noMembers")} />
        ) : (
          <ul className="divide-y divide-line/70">
            {members.data.map((member) => (
              <li key={member.user.id} className="flex items-center gap-3 py-2.5">
                <Link to={`/u/${member.user.username}`} className="shrink-0">
                  <Avatar
                    src={member.user.avatar_url}
                    name={member.user.full_name}
                    username={member.user.username}
                    size="sm"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/u/${member.user.username}`}
                    className="block truncate text-[0.8125rem] font-extrabold text-brand-950 hover:underline"
                  >
                    {member.user.full_name}
                    {member.user.id === profile?.id && (
                      <span className="ml-1 text-[0.6875rem] font-semibold text-subtle">
                        ({t("common.you")})
                      </span>
                    )}
                  </Link>
                  <p className="truncate text-[0.6875rem] text-muted">@{member.user.username}</p>
                </div>
                <Badge
                  tone={
                    member.role === "owner"
                      ? "brand"
                      : member.role === "moderator"
                        ? "accent"
                        : "muted"
                  }
                >
                  {member.role === "owner"
                    ? t("common.owner")
                    : member.role === "moderator"
                      ? t("common.moderator")
                      : t("common.member")}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </div>

      <CommunityManagerModal open={manageOpen} onClose={() => setManageOpen(false)} community={community} />
    </section>
  );
}

export function CommunityDetailPage() {
  const { slug = "" } = useParams();
  const { profile } = useAuth();
  const { t, language } = useI18n();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { open: openComposer } = useCreatePost();
  const [tab, setTab] = useState<CommunityTab>("posts");
  const [sort, setSort] = useState<FeedSort>("latest");
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const result = useAsyncData<{ community: Community | null; owner: Profile | null }>(
    async () => {
      const community = await getCommunityBySlug(slug, profile?.id ?? null);
      const owner = community ? await getProfileById(community.owner_id) : null;
      return { community, owner };
    },
    [slug, profile?.id],
  );

  const community = result.data?.community ?? null;
  const owner = result.data?.owner ?? null;
  useDocumentTitle(community?.name ?? t("community.title"));

  const isMember = Boolean(community && (community.membership_status === "active" || community.role));
  const canView = Boolean(
    community &&
      (community.visibility === "public" || isMember || community.owner_id === profile?.id),
  );
  const canManage = Boolean(community && (community.role === "owner" || community.role === "moderator"));
  const isOwner = Boolean(community && community.owner_id === profile?.id);

  const feed = useInfiniteItems<Post>(
    (cursor) =>
      community && profile && canView
        ? getCommunityFeed({ communityId: community.id, meId: profile.id, sort, cursor })
        : Promise.resolve({ items: [], nextCursor: null }),
    `${community?.id ?? "none"}:${sort}:${canView}`,
  );

  useInfiniteScroll(
    sentinelRef,
    () => void feed.loadMore(),
    Boolean(community) && canView && tab === "posts" && feed.hasMore && !feed.loadingMore,
  );

  function patchCommunity(next: Community) {
    result.setData((current) => (current ? { ...current, community: next } : current));
  }

  async function copyLink() {
    if (!community) return;
    const copied = await copyText(`${window.location.origin}/c/${community.slug}`);
    toast({ title: copied ? t("common.copied") : t("common.error"), variant: copied ? "success" : "error" });
  }

  async function removeCommunity() {
    if (!community) return;
    setDeleting(true);
    try {
      await deleteCommunity(community.id);
      toast({ title: t("community.deleted"), variant: "success" });
      navigate("/communities", { replace: true });
    } catch (error) {
      const normalized = normalizeError(error);
      toast({
        title: t("community.deleteFailed"),
        description: t(`error.${normalized.code}` as Parameters<typeof t>[0]),
        variant: "error",
      });
      setDeleting(false);
    }
  }

  if (result.loading) {
    return (
      <div className="space-y-4">
        <div className="surface h-48 animate-pulse bg-cream/60" />
        <FeedSkeleton count={2} />
      </div>
    );
  }

  if (result.error) return <ErrorState error={result.error} onRetry={result.reload} />;

  if (!community) {
    return (
      <div className="surface">
        <EmptyState
          icon={<UserX className="h-5 w-5" />}
          title={t("community.notFound")}
          description={t("community.notFoundBody")}
          action={
            <Link to="/communities">
              <Button variant="secondary" size="sm">
                {t("community.title")}
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section className="surface overflow-hidden">
        <div className="relative h-32 bg-brand-950 sm:h-44">
          {community.cover_url ? (
            <img src={community.cover_url} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="absolute inset-0" aria-hidden="true">
              <div className="absolute -right-10 -top-16 h-52 w-52 rounded-full border border-white/10" />
              <div className="absolute right-8 top-0 h-36 w-36 rounded-full bg-brand-800/70" />
              <svg className="absolute bottom-0 left-0 w-full opacity-40" viewBox="0 0 600 120" fill="none">
                <path d="M0 96c100-52 190-52 300 0s200 48 300 0v24H0Z" fill="#0B5F59" />
                <path d="M0 108c120-40 220-30 320 8s190 30 280-10v14H0Z" fill="#36E0B5" fillOpacity=".2" />
              </svg>
            </div>
          )}
        </div>

        <div className="px-4 pb-4 sm:px-5">
          <div className="-mt-8 flex items-end justify-between gap-2 sm:-mt-10">
            <span className="rounded-2xl ring-4 ring-paper">
              <Avatar
                src={community.avatar_url}
                name={community.name}
                size="xl"
                className="rounded-2xl sm:h-26 sm:w-26"
              />
            </span>

            <div className="mb-1 flex items-center gap-1.5">
              {!isOwner && (
                <CommunityJoinButton community={community} onChange={patchCommunity} size="sm" />
              )}
              {isMember && !isOwner && (
                <LeaveCommunityButton
                  community={community}
                  onLeft={() => navigate("/communities")}
                />
              )}

              <Dropdown
                align="right"
                label={t("a11y.moreOptions")}
                trigger={({ toggle, open, menuId }) => (
                  <button
                    type="button"
                    onClick={toggle}
                    aria-haspopup="menu"
                    aria-expanded={open}
                    aria-controls={open ? menuId : undefined}
                    aria-label={t("a11y.moreOptions")}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-paper text-muted transition hover:border-line-strong hover:text-brand-950"
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                )}
              >
                {(close) => (
                  <>
                    <DropdownItem
                      icon={<Copy className="h-3.5 w-3.5" />}
                      onSelect={() => {
                        close();
                        void copyLink();
                      }}
                    >
                      {t("common.copyLink")}
                    </DropdownItem>
                    {isMember && (
                      <DropdownItem
                        icon={<PenLine className="h-3.5 w-3.5" />}
                        onSelect={() => {
                          close();
                          openComposer({ communityId: community.id });
                        }}
                      >
                        {t("community.postSomething")}
                      </DropdownItem>
                    )}
                    {canManage && (
                      <DropdownItem
                        icon={<Settings className="h-3.5 w-3.5" />}
                        onSelect={() => {
                          close();
                          setEditOpen(true);
                        }}
                      >
                        {t("community.editTitle")}
                      </DropdownItem>
                    )}
                    <DropdownDivider />
                    {isOwner ? (
                      <DropdownItem
                        danger
                        icon={<Shield className="h-3.5 w-3.5" />}
                        onSelect={() => {
                          close();
                          setDeleteOpen(true);
                        }}
                      >
                        {t("common.delete")}
                      </DropdownItem>
                    ) : (
                      <DropdownItem
                        icon={<Shield className="h-3.5 w-3.5" />}
                        onSelect={() => {
                          close();
                          setReportOpen(true);
                        }}
                      >
                        {t("community.report")}
                      </DropdownItem>
                    )}
                  </>
                )}
              </Dropdown>
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-extrabold tracking-[-0.03em] text-brand-950 sm:text-2xl">
              {community.name}
            </h1>
            <Badge
              tone={community.visibility === "private" ? "muted" : "brand"}
              icon={community.visibility === "private" ? <Lock className="h-3 w-3" /> : <Globe2 className="h-3 w-3" />}
            >
              {community.visibility === "private" ? t("common.private") : t("common.public")}
            </Badge>
          </div>
          <p className="text-xs font-semibold text-muted">/c/{community.slug}</p>

          {community.description && (
            <p className="mt-2.5 text-sm leading-relaxed text-muted">{community.description}</p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              {community.member_count === 1
                ? t("community.memberCountOne")
                : t("community.membersCount", {
                    count: formatNumber(community.member_count, language),
                  })}
            </span>
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-3.5 w-3.5" />
              {t("community.aboutCreated", { date: formatDate(community.created_at, language) })}
            </span>
          </div>

          {community.membership_status === "pending" && (
            <div className="mt-3 rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
              {t("community.pendingMembership")}
            </div>
          )}
        </div>
      </section>

      {canView ? (
        <>
          <Tabs
            ariaLabel={community.name}
            value={tab}
            onChange={setTab}
            items={[
              { value: "posts", label: t("community.posts") },
              { value: "about", label: t("community.about") },
              { value: "members", label: t("community.membersTab") },
            ]}
          />

          {tab === "posts" && (
            <div className="space-y-4">
              {isMember && <ComposerPrompt communityId={community.id} label={t("community.postSomething")} />}

              <div className="flex items-center justify-between gap-2">
                <Tabs
                  variant="pill"
                  ariaLabel={t("community.posts")}
                  value={sort}
                  onChange={setSort}
                  items={[
                    { value: "latest", label: t("feed.latest") },
                    { value: "popular", label: t("feed.popular") },
                  ]}
                />
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<Plus className="h-3.5 w-3.5" />}
                  onClick={() => openComposer({ communityId: community.id })}
                >
                  {t("post.post")}
                </Button>
              </div>

              {feed.loading ? (
                <FeedSkeleton count={2} />
              ) : feed.error ? (
                <ErrorState error={feed.error} onRetry={() => void feed.refresh()} />
              ) : feed.items.length === 0 ? (
                <div className="surface">
                  <EmptyState
                    icon={<PenLine className="h-5 w-5" />}
                    title={t("community.noPosts")}
                    description={t("community.noPostsBody")}
                    action={
                      <Button size="sm" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => openComposer({ communityId: community.id })}>
                        {t("community.postSomething")}
                      </Button>
                    }
                  />
                </div>
              ) : (
                <>
                  {feed.items.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      onDeleted={(id) => feed.removeItem((item) => item.id === id)}
                      onChanged={(id, patch) =>
                        feed.updateItem((item) => item.id === id, (item) => ({ ...item, ...patch }))
                      }
                    />
                  ))}
                  <div ref={sentinelRef} aria-hidden="true" className="h-1" />
                  {feed.moreError && (
                    <ErrorState compact error={feed.moreError} onRetry={() => void feed.loadMore()} />
                  )}
                  {feed.hasMore && (
                    <div className="flex justify-center pb-4">
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={feed.loadingMore}
                        onClick={() => void feed.loadMore()}
                      >
                        {t("common.loadMore")}
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {tab === "about" && (
            <section className="surface space-y-4 p-5">
              <div>
                <h2 className="text-[0.6875rem] font-extrabold uppercase tracking-[0.13em] text-brand-700">
                  {t("community.about")}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-brand-950">
                  {community.description || t("common.none")}
                </p>
              </div>

              <dl className="grid gap-3 sm:grid-cols-2">
                {owner && (
                  <div className="rounded-xl border border-line px-3.5 py-3">
                    <dt className="text-[0.6875rem] font-bold uppercase tracking-[0.1em] text-subtle">
                      {t("community.owner")}
                    </dt>
                    <dd className="mt-1">
                      <Link
                        to={`/u/${owner.username}`}
                        className="flex items-center gap-2 text-sm font-bold text-brand-950 hover:underline"
                      >
                        <Avatar
                          src={owner.avatar_url}
                          name={owner.full_name}
                          username={owner.username}
                          size="xs"
                        />
                        {owner.full_name}
                      </Link>
                    </dd>
                  </div>
                )}
                <div className="rounded-xl border border-line px-3.5 py-3">
                  <dt className="text-[0.6875rem] font-bold uppercase tracking-[0.1em] text-subtle">
                    {t("community.visibility")}
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-brand-950">
                    {community.visibility === "private" ? t("community.private") : t("community.public")}
                  </dd>
                </div>
                <div className="rounded-xl border border-line px-3.5 py-3">
                  <dt className="text-[0.6875rem] font-bold uppercase tracking-[0.1em] text-subtle">
                    {t("community.about")}
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-brand-950">
                    {t("community.aboutCreated", { date: formatDate(community.created_at, language) })}
                  </dd>
                </div>
              </dl>
            </section>
          )}

          {tab === "members" && <MembersTab community={community} />}
        </>
      ) : (
        <div className="surface">
          <EmptyState
            icon={<Lock className="h-5 w-5" />}
            title={t("community.privateTitle")}
            description={
              community.membership_status === "pending"
                ? t("community.pendingMembership")
                : t("community.privateBody")
            }
            action={
              community.membership_status === "pending" ? undefined : (
                <CommunityJoinButton community={community} onChange={patchCommunity} />
              )
            }
          />
        </div>
      )}

      <CommunityFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        community={community}
        onSaved={patchCommunity}
      />

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="community"
        targetId={community.id}
        targetName={community.name}
        title={t("report.communityTitle")}
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={removeCommunity}
        loading={deleting}
        destructive
        title={t("community.deleteTitle")}
        description={t("community.deleteBody")}
        confirmLabel={t("common.delete")}
      />
    </div>
  );
}
