import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  CalendarDays,
  Flag,
  Globe2,
  Link2,
  Lock,
  MapPin,
  MoreHorizontal,
  Settings,
  Shield,
  UserX,
} from "lucide-react";
import type { FollowEdge, Post, Profile, ProfileStats } from "@/types/models";
import type { FollowState } from "@/services/relationships.service";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useToast } from "@/components/ui/ToastProvider";
import {
  blockUser,
  getProfileByUsername,
  getProfileStats,
  unblockUser,
  isBlocked,
} from "@/services/profiles.service";
import { getPostsByAuthor } from "@/services/posts.service";
import { getFollowState, getFollowers, getFollowing, type FollowRelationship } from "@/services/relationships.service";
import { ReportModal } from "@/features/moderation/ReportModal";
import { FollowButton } from "@/features/relationships/FollowButton";
import {
  Dropdown,
  DropdownDivider,
  DropdownItem,
} from "@/components/ui/Dropdown";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Modal } from "@/components/ui/Modal";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { FeedSkeleton, ListSkeleton } from "@/components/ui/LoadingSkeleton";
import { Spinner } from "@/components/ui/Spinner";
import { PostCard } from "@/components/shared/PostCard";
import { UserCard } from "@/components/shared/UserCard";
import { PostContent } from "@/components/shared/PostContent";
import { copyText } from "@/lib/clipboard";
import { formatDate, formatNumber, safeExternalUrl } from "@/lib/format";
import { normalizeError } from "@/lib/errors";
import { cn } from "@/lib/cn";

type ProfileTab = "posts" | "about" | "media";

function FollowListModal({
  open,
  onClose,
  title,
  userId,
  mode,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  userId: string;
  mode: "followers" | "following";
}) {
  const { t } = useI18n();
  const result = useAsyncData<FollowEdge[]>(
    () => (open && userId ? (mode === "followers" ? getFollowers(userId) : getFollowing(userId)) : Promise.resolve([])),
    [open, userId, mode],
  );

  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      {result.loading ? (
        <ListSkeleton rows={5} />
      ) : result.error ? (
        <ErrorState compact error={result.error} onRetry={result.reload} />
      ) : !result.data || result.data.length === 0 ? (
        <EmptyState
          compact
          icon={<Shield className="h-5 w-5" />}
          title={mode === "followers" ? t("profile.noFollowers") : t("profile.noFollowing")}
        />
      ) : (
        <div className="divide-y divide-line/70">
          {result.data.map((edge) => (
            <UserCard
              key={edge.user.id}
              user={edge.user}
              action={
                <FollowButton
                  targetId={edge.user.id}
                  targetUsername={edge.user.username}
                  targetIsPrivate={Boolean(edge.user.is_private)}
                />
              }
            />
          ))}
        </div>
      )}
    </Modal>
  );
}

export function ProfilePage() {
  const { username = "" } = useParams();
  const { profile: me } = useAuth();
  const { t, language } = useI18n();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [tab, setTab] = useState<ProfileTab>("posts");
  const [followersOpen, setFollowersOpen] = useState(false);
  const [followingOpen, setFollowingOpen] = useState(false);
  const [confirmBlock, setConfirmBlock] = useState(false);
  const [blocking, setBlocking] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const handle = username === "me" ? me?.username ?? "" : username;
  const isSelf = Boolean(me && handle && me.username.toLowerCase() === handle.toLowerCase());

  const result = useAsyncData<{
    target: Profile | null;
    stats: ProfileStats | null;
    posts: Post[];
    relation: FollowState | null;
    blocked: boolean;
  }>(async () => {
    const target = await getProfileByUsername(handle);
    if (!target) return { target: null, stats: null, posts: [] as Post[], relation: null, blocked: false };
    const stats = await getProfileStats(target.id);
    const posts = me ? await getPostsByAuthor({ authorId: target.id, meId: me.id, limit: 30 }) : [];
    const relation = me && me.id !== target.id ? await getFollowState(me.id, target.id) : null;
    const blocked = me && me.id !== target.id ? await isBlocked(me.id, target.id) : false;
    return { target, stats, posts, relation, blocked };
  }, [handle, me?.id]);

  const target = result.data?.target as Profile | null | undefined;
  const stats = result.data?.stats as ProfileStats | null | undefined;
  const posts = useMemo(() => result.data?.posts ?? [], [result.data]);
  const relation = result.data?.relation;
  const blocked = result.data?.blocked ?? false;

  useDocumentTitle(target ? `${target.full_name} (@${target.username})` : t("profile.notFound"));

  const isPrivateLocked =
    Boolean(target?.is_private) &&
    !isSelf &&
    relation?.outgoing !== "accepted" &&
    !blocked;

  function patchRelation(outgoing: FollowRelationship) {
    result.setData((current) =>
      current
        ? { ...current, relation: { outgoing, followsMe: current.relation?.followsMe ?? false } }
        : current,
    );
  }

  async function toggleBlock() {
    if (!me || !target) return;
    setBlocking(true);
    try {
      if (blocked) {
        await unblockUser(me.id, target.id);
        result.setData((current) => (current ? { ...current, blocked: false } : current));
        toast({ title: t("profile.unblocked"), variant: "success" });
      } else {
        await blockUser(me.id, target.id);
        result.setData((current) =>
          current
            ? {
                ...current,
                blocked: true,
                posts: [],
                relation: { outgoing: "none", followsMe: false },
              }
            : current,
        );
        toast({ title: t("profile.blocked"), variant: "success" });
      }
      setConfirmBlock(false);
    } catch (error) {
      const normalized = normalizeError(error);
      toast({
        title: t("profile.blockFailed"),
        description: t(`error.${normalized.code}` as Parameters<typeof t>[0]),
        variant: "error",
      });
    } finally {
      setBlocking(false);
    }
  }

  async function copyProfileLink() {
    if (!target) return;
    const copied = await copyText(`${window.location.origin}/u/${target.username}`);
    toast({ title: copied ? t("common.copied") : t("common.error"), variant: copied ? "success" : "error" });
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

  if (!target) {
    return (
      <div className="surface">
        <EmptyState
          icon={<UserX className="h-5 w-5" />}
          title={t("profile.notFound")}
          description={t("profile.notFoundBody")}
          action={
            <Button variant="secondary" size="sm" onClick={() => navigate("/explore")}>
              {t("explore.title")}
            </Button>
          }
        />
      </div>
    );
  }

  const mediaPosts = posts.filter((post) => post.media.length > 0);
  const website = safeExternalUrl(target.website);

  return (
    <div className="space-y-4">
      <section className="surface overflow-hidden">
        <div className="relative h-36 bg-brand-950 sm:h-44">
          {target.cover_url ? (
            <img src={target.cover_url} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="absolute inset-0" aria-hidden="true">
              <div className="absolute -right-12 -top-16 h-56 w-56 rounded-full border border-white/10" />
              <div className="absolute right-6 top-0 h-40 w-40 rounded-full bg-brand-800/70" />
              <svg className="absolute bottom-0 left-0 w-full opacity-40" viewBox="0 0 600 120" fill="none">
                <path d="M0 96c100-52 190-52 300 0s200 48 300 0v24H0Z" fill="#0B5F59" />
                <path d="M0 108c120-40 220-30 320 8s190 30 280-10v14H0Z" fill="#36E0B5" fillOpacity=".2" />
              </svg>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-brand-950/35 to-transparent" />
        </div>

        <div className="px-4 pb-4 sm:px-5">
          <div className="-mt-9 flex items-end justify-between gap-2 sm:-mt-12">
            <span className="rounded-full ring-4 ring-paper">
              <Avatar
                src={target.avatar_url}
                name={target.full_name}
                username={target.username}
                size="xl"
                className="sm:h-28 sm:w-28"
              />
            </span>

            <div className="mb-1 flex items-center gap-1.5">
              {isSelf ? (
                <Link to="/settings?tab=profile">
                  <Button variant="secondary" size="sm" icon={<Settings className="h-3.5 w-3.5" />}>
                    {t("profile.edit")}
                  </Button>
                </Link>
              ) : (
                <>
                  <FollowButton
                    targetId={target.id}
                    targetUsername={target.username}
                    targetIsPrivate={target.is_private}
                    initialStatus={relation?.outgoing ?? "none"}
                    onChanged={patchRelation}
                  />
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
                        <DropdownItem icon={<Link2 className="h-3.5 w-3.5" />} onSelect={() => { close(); void copyProfileLink(); }}>
                          {t("common.copyLink")}
                        </DropdownItem>
                        <DropdownItem icon={<Flag className="h-3.5 w-3.5" />} onSelect={() => { close(); setReportOpen(true); }}>
                          {t("profile.report")}
                        </DropdownItem>
                        <DropdownDivider />
                        <DropdownItem danger icon={<Shield className="h-3.5 w-3.5" />} onSelect={() => { close(); setConfirmBlock(true); }}>
                          {blocked ? t("profile.unblock") : t("profile.block")}
                        </DropdownItem>
                      </>
                    )}
                  </Dropdown>
                </>
              )}
            </div>
          </div>

          <div className="mt-2.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h1 className="text-xl font-extrabold tracking-[-0.03em] text-brand-950 sm:text-2xl">
                {target.full_name}
              </h1>
              {target.is_private && (
                <Badge tone="muted" icon={<Lock className="h-3 w-3" />}>{t("profile.privateBadge")}</Badge>
              )}
              {relation?.followsMe && <Badge tone="brand">{t("profile.mutual")}</Badge>}
              {blocked && <Badge tone="danger">{t("profile.blocked")}</Badge>}
            </div>
            <p className="text-sm text-muted">@{target.username}</p>
          </div>

          {target.bio && (
            <div className="mt-3">
              <PostContent content={target.bio} limit={160} className="text-sm" />
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
            {target.location && (
              <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{target.location}</span>
            )}
            {website && (
              <a
                href={website}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline"
              >
                <Globe2 className="h-3.5 w-3.5" />
                {target.website}
              </a>
            )}
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-3.5 w-3.5" />
              {t("profile.joined", { date: formatDate(target.created_at, language) })}
            </span>
          </div>

          {stats && (
            <div className="mt-4 flex items-center gap-5 border-t border-line pt-3">
              <span className="text-xs text-muted">
                <strong className="text-[0.9375rem] font-extrabold text-brand-950">{formatNumber(stats.posts, language)}</strong>{" "}
                {t("profile.posts")}
              </span>
              <button
                type="button"
                onClick={() => setFollowersOpen(true)}
                className="text-xs text-muted transition hover:text-brand-950"
              >
                <strong className="text-[0.9375rem] font-extrabold text-brand-950">{formatNumber(stats.followers, language)}</strong>{" "}
                {t("profile.followers")}
              </button>
              <button
                type="button"
                onClick={() => setFollowingOpen(true)}
                className="text-xs text-muted transition hover:text-brand-950"
              >
                <strong className="text-[0.9375rem] font-extrabold text-brand-950">{formatNumber(stats.following, language)}</strong>{" "}
                {t("profile.followingCount")}
              </button>
            </div>
          )}
        </div>
      </section>

      {blocked ? (
        <div className="surface">
          <EmptyState
            icon={<Shield className="h-5 w-5" />}
            title={t("profile.blocked")}
            description={t("profile.blockBody", { username: target.username })}
            action={
              <Button variant="secondary" size="sm" onClick={() => void toggleBlock()} loading={blocking}>
                {t("profile.unblock")}
              </Button>
            }
          />
        </div>
      ) : isPrivateLocked ? (
        <div className="surface">
          <EmptyState
            icon={<Lock className="h-5 w-5" />}
            title={t("profile.privateTitle")}
            description={t("profile.privateBody")}
            action={
              <FollowButton
                targetId={target.id}
                targetUsername={target.username}
                targetIsPrivate={target.is_private}
                initialStatus={relation?.outgoing ?? "none"}
                onChanged={patchRelation}
              />
            }
          />
        </div>
      ) : (
        <>
          <Tabs
            ariaLabel={target.full_name}
            value={tab}
            onChange={setTab}
            items={[
              { value: "posts", label: t("profile.tabPosts"), count: posts.length },
              { value: "about", label: t("profile.tabAbout") },
              { value: "media", label: t("profile.tabMedia"), count: mediaPosts.length },
            ]}
          />

          {tab === "posts" && (
            posts.length === 0 ? (
              <div className="surface">
                <EmptyState
                  icon={<Settings className="h-5 w-5" />}
                  title={t("profile.noPosts")}
                  description={isSelf ? t("profile.noPostsOwn") : t("profile.noPostsOther")}
                />
              </div>
            ) : (
              <div className="space-y-4">
                {posts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    onDeleted={(id) =>
                      result.setData((current) =>
                        current ? { ...current, posts: current.posts.filter((item) => item.id !== id) } : current,
                      )
                    }
                    onChanged={(id, patch) =>
                      result.setData((current) =>
                        current
                          ? { ...current, posts: current.posts.map((item) => (item.id === id ? { ...item, ...patch } : item)) }
                          : current,
                      )
                    }
                  />
                ))}
              </div>
            )
          )}

          {tab === "about" && (
            <section className="surface space-y-4 p-5">
              <div>
                <h2 className="text-[0.6875rem] font-extrabold uppercase tracking-[0.13em] text-brand-700">
                  {t("profile.aboutTitle")}
                </h2>
                <p className={cn("mt-2 text-sm leading-relaxed", target.bio ? "text-brand-950" : "text-muted")}>
                  {target.bio || t("profile.noBio")}
                </p>
              </div>
              <dl className="grid gap-3 sm:grid-cols-2">
                {target.location && (
                  <div className="rounded-xl border border-line px-3.5 py-3">
                    <dt className="text-[0.6875rem] font-bold uppercase tracking-[0.1em] text-subtle">{t("profile.location")}</dt>
                    <dd className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-brand-950">
                      <MapPin className="h-3.5 w-3.5 text-muted" />{target.location}
                    </dd>
                  </div>
                )}
                {website && (
                  <div className="rounded-xl border border-line px-3.5 py-3">
                    <dt className="text-[0.6875rem] font-bold uppercase tracking-[0.1em] text-subtle">{t("profile.website")}</dt>
                    <dd className="mt-0.5 truncate text-sm font-semibold">
                      <a href={website} target="_blank" rel="noreferrer noopener" className="text-brand-700 hover:underline">
                        {target.website}
                      </a>
                    </dd>
                  </div>
                )}
                <div className="rounded-xl border border-line px-3.5 py-3">
                  <dt className="text-[0.6875rem] font-bold uppercase tracking-[0.1em] text-subtle">{t("profile.joined", { date: "" })}</dt>
                  <dd className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-brand-950">
                    <CalendarDays className="h-3.5 w-3.5 text-muted" />{formatDate(target.created_at, language)}
                  </dd>
                </div>
              </dl>
            </section>
          )}

          {tab === "media" && (
            mediaPosts.length === 0 ? (
              <div className="surface">
                <EmptyState icon={<Globe2 className="h-5 w-5" />} title={t("profile.mediaEmpty")} description={t("profile.mediaEmptyBody")} />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {mediaPosts.flatMap((post) =>
                  post.media.map((item) => (
                    <Link
                      key={item.id}
                      to={`/post/${post.id}`}
                      className="group relative aspect-square overflow-hidden rounded-lg bg-brand-950/5"
                    >
                      {item.media_type === "video" ? (
                        <video src={item.url} muted playsInline className="h-full w-full object-cover" />
                      ) : (
                        <img src={item.url} alt="" loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]" />
                      )}
                      <span className="absolute inset-0 bg-brand-950/0 transition group-hover:bg-brand-950/10" />
                    </Link>
                  )),
                )}
              </div>
            )
          )}
        </>
      )}

      <FollowListModal
        open={followersOpen}
        onClose={() => setFollowersOpen(false)}
        title={t("profile.followersTitle")}
        userId={target.id}
        mode="followers"
      />
      <FollowListModal
        open={followingOpen}
        onClose={() => setFollowingOpen(false)}
        title={t("profile.followingTitle")}
        userId={target.id}
        mode="following"
      />

      <ConfirmDialog
        open={confirmBlock}
        onClose={() => setConfirmBlock(false)}
        onConfirm={toggleBlock}
        loading={blocking}
        destructive={!blocked}
        title={blocked ? t("profile.unblock") : t("profile.blockTitle", { username: target.username })}
        description={t("profile.blockBody", { username: target.username })}
        confirmLabel={blocked ? t("profile.unblock") : t("profile.block")}
      />

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="user"
        targetId={target.id}
        targetName={`@${target.username}`}
        title={t("report.userTitle", { name: target.username })}
      />
    </div>
  );
}

export function MyProfileRedirect() {
  const { profile, profileLoading } = useAuth();
  if (profileLoading && !profile) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    );
  }
  if (!profile) return <ProfilePage />;
  return <ProfilePage />;
}
