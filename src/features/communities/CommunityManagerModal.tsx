import { useState } from "react";
import { Check, MoreHorizontal, ShieldCheck, UserMinus, X } from "lucide-react";
import type { Community, CommunityMember } from "@/types/models";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useToast } from "@/components/ui/ToastProvider";
import {
  getCommunityMembers,
  removeCommunityMember,
  setMemberRole,
  setMembershipStatus,
} from "@/services/communities.service";
import { normalizeError } from "@/lib/errors";
import { Modal } from "@/components/ui/Modal";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import { Dropdown, DropdownItem } from "@/components/ui/Dropdown";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { ListSkeleton } from "@/components/ui/LoadingSkeleton";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

type ManagerTab = "members" | "requests";

export function CommunityManagerModal({
  open,
  onClose,
  community,
}: {
  open: boolean;
  onClose: () => void;
  community: Community;
}) {
  const { profile } = useAuth();
  const { t } = useI18n();
  const { toast } = useToast();
  const [tab, setTab] = useState<ManagerTab>("members");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [removeTarget, setRemoveTarget] = useState<CommunityMember | null>(null);

  const members = useAsyncData<CommunityMember[]>(
    () =>
      open
        ? getCommunityMembers({
            communityId: community.id,
            status: tab === "members" ? "active" : "pending",
          })
        : Promise.resolve([]),
    [open, community.id, tab],
  );

  const canReview = community.role === "owner" || community.role === "moderator";

  function fail(error: unknown) {
    const normalized = normalizeError(error);
    toast({
      title: t("community.requestFailed"),
      description: t(`error.${normalized.code}` as Parameters<typeof t>[0]),
      variant: "error",
    });
  }

  async function updateStatus(member: CommunityMember, status: "active" | "pending") {
    setBusyId(member.user.id);
    try {
      await setMembershipStatus(community.id, member.user.id, status);
      members.setData((current) => (current ?? []).filter((item) => item.user.id !== member.user.id));
      toast({
        title: status === "active" ? t("community.approved") : t("community.rejected"),
        variant: "success",
      });
    } catch (error) {
      fail(error);
    } finally {
      setBusyId(null);
    }
  }

  async function rejectRequest(member: CommunityMember) {
    setBusyId(member.user.id);
    try {
      await removeCommunityMember(community.id, member.user.id);
      members.setData((current) => (current ?? []).filter((item) => item.user.id !== member.user.id));
      toast({ title: t("community.rejected"), variant: "success" });
    } catch (error) {
      fail(error);
    } finally {
      setBusyId(null);
    }
  }

  async function removeMember(member: CommunityMember) {
    setBusyId(member.user.id);
    try {
      await removeCommunityMember(community.id, member.user.id);
      members.setData((current) => (current ?? []).filter((item) => item.user.id !== member.user.id));
      toast({ title: t("community.memberRemoved"), variant: "success" });
      setRemoveTarget(null);
    } catch (error) {
      fail(error);
    } finally {
      setBusyId(null);
    }
  }

  async function changeRole(member: CommunityMember, role: "moderator" | "member") {
    setBusyId(member.user.id);
    try {
      await setMemberRole(community.id, member.user.id, role);
      members.setData((current) =>
        (current ?? []).map((item) =>
          item.user.id === member.user.id ? { ...item, role } : item,
        ),
      );
      toast({ title: t("common.save"), variant: "success" });
    } catch (error) {
      const normalized = normalizeError(error);
      toast({
        title: t("community.roleFailed"),
        description: t(`error.${normalized.code}` as Parameters<typeof t>[0]),
        variant: "error",
      });
    } finally {
      setBusyId(null);
    }
  }

  const rows = members.data ?? [];

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        size="lg"
        title={t("community.manage")}
        description={community.name}
      >
        <Tabs
          ariaLabel={t("community.manage")}
          value={tab}
          onChange={setTab}
          items={[
            { value: "members", label: t("community.membersTab") },
            ...(canReview
              ? [{ value: "requests" as ManagerTab, label: t("community.requests") }]
              : []),
          ]}
        />

        <div className="mt-4">
          {members.loading ? (
            <ListSkeleton rows={5} />
          ) : members.error ? (
            <ErrorState compact error={members.error} onRetry={members.reload} />
          ) : rows.length === 0 ? (
            <EmptyState
              compact
              icon={<ShieldCheck className="h-5 w-5" />}
              title={tab === "members" ? t("community.noMembers") : t("community.noRequests")}
              description={tab === "members" ? undefined : t("community.noRequestsBody")}
            />
          ) : (
            <ul className="divide-y divide-line/70">
              {rows.map((member) => {
                const isSelf = member.user.id === profile?.id;
                const isOwner = member.role === "owner";
                const busy = busyId === member.user.id;

                return (
                  <li key={member.user.id} className="flex items-center gap-3 py-3">
                    <Avatar
                      src={member.user.avatar_url}
                      name={member.user.full_name}
                      username={member.user.username}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.8125rem] font-extrabold text-brand-950">
                        {member.user.full_name}
                        {isSelf && (
                          <span className="ml-1.5 text-[0.6875rem] font-semibold text-subtle">
                            ({t("common.you")})
                          </span>
                        )}
                      </p>
                      <p className="truncate text-[0.6875rem] text-muted">@{member.user.username}</p>
                    </div>

                    {tab === "requests" ? (
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="soft"
                          loading={busy}
                          icon={<Check className="h-3.5 w-3.5" />}
                          onClick={() => void updateStatus(member, "active")}
                        >
                          {t("community.approve")}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={busy}
                          icon={<X className="h-3.5 w-3.5" />}
                          onClick={() => void rejectRequest(member)}
                          aria-label={t("community.reject")}
                        >
                          <span className="max-sm:sr-only">{t("community.reject")}</span>
                        </Button>
                      </div>
                    ) : (
                      <div className="flex shrink-0 items-center gap-2">
                        <Badge
                          tone={isOwner ? "brand" : member.role === "moderator" ? "accent" : "muted"}
                        >
                          {isOwner
                            ? t("common.owner")
                            : member.role === "moderator"
                              ? t("common.moderator")
                              : t("common.member")}
                        </Badge>

                        {canReview && !isOwner && !isSelf && (
                          <Dropdown
                            align="right"
                            label={t("a11y.moreOptions")}
                            trigger={({ toggle, open: menuOpen, menuId }) => (
                              <button
                                type="button"
                                onClick={toggle}
                                aria-haspopup="menu"
                                aria-expanded={menuOpen}
                                aria-controls={menuOpen ? menuId : undefined}
                                aria-label={t("a11y.moreOptions")}
                                disabled={busy}
                                className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition hover:bg-brand-950/5 hover:text-brand-950 disabled:opacity-50"
                              >
                                <MoreHorizontal className="h-4 w-4" />
                              </button>
                            )}
                          >
                            {(close) => (
                              <>
                                <DropdownItem
                                  icon={<ShieldCheck className="h-3.5 w-3.5" />}
                                  onSelect={() => {
                                    close();
                                    void changeRole(
                                      member,
                                      member.role === "moderator" ? "member" : "moderator",
                                    );
                                  }}
                                >
                                  {member.role === "moderator"
                                    ? t("community.removeModerator")
                                    : t("community.makeModerator")}
                                </DropdownItem>
                                <DropdownItem
                                  danger
                                  icon={<UserMinus className="h-3.5 w-3.5" />}
                                  onSelect={() => {
                                    close();
                                    setRemoveTarget(member);
                                  }}
                                >
                                  {t("community.removeMember")}
                                </DropdownItem>
                              </>
                            )}
                          </Dropdown>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        onConfirm={() => (removeTarget ? removeMember(removeTarget) : Promise.resolve())}
        loading={Boolean(removeTarget && busyId === removeTarget.user.id)}
        destructive
        title={t("community.removeMemberTitle", { name: removeTarget?.user.full_name ?? "" })}
        description={t("community.removeMemberBody")}
        confirmLabel={t("community.removeMember")}
      />
    </>
  );
}
