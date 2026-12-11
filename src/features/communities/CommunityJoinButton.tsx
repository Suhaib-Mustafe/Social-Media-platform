import { useState } from "react";
import { Check, Clock, LogOut, UserPlus } from "lucide-react";
import type { Community } from "@/types/models";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { joinCommunity, leaveCommunity } from "@/services/communities.service";
import { normalizeError } from "@/lib/errors";

interface CommunityJoinButtonProps {
  community: Community;
  onChange?: (community: Community) => void;
  size?: "sm" | "md";
  fullWidth?: boolean;
}

export function CommunityJoinButton({
  community,
  onChange,
  size = "sm",
  fullWidth,
}: CommunityJoinButtonProps) {
  const { user } = useAuth();
  const { t } = useI18n();
  const { toast } = useToast();
  const [status, setStatus] = useState(community.membership_status);
  const [role, setRole] = useState(community.role);
  const [loading, setLoading] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);

  if (!user) return null;
  if (role === "owner") return null;

  function apply(nextStatus: Community["membership_status"]) {
    setStatus(nextStatus);
    onChange?.({ ...community, membership_status: nextStatus, role });
  }

  async function handleJoin() {
    if (loading || !user) return;
    setLoading(true);
    try {
      const next = await joinCommunity(user.id, community);
      setRole("member");
      apply(next);
      toast({
        title: next === "pending" ? t("profile.followRequestSent") : t("community.joined"),
        variant: "success",
      });
    } catch (error) {
      const normalized = normalizeError(error);
      toast({
        title: t("community.joinFailed"),
        description: t(`error.${normalized.code}` as Parameters<typeof t>[0]),
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleLeave() {
    if (!user) return;
    setLoading(true);
    try {
      await leaveCommunity(user.id, community.id);
      setRole(null);
      apply(null);
      setConfirmLeave(false);
      toast({ title: t("community.left"), variant: "success" });
    } catch (error) {
      const normalized = normalizeError(error);
      toast({
        title: t("community.leaveFailed"),
        description: t(`error.${normalized.code}` as Parameters<typeof t>[0]),
        variant: "error",
      });
      setLoading(false);
    }
  }

  if (status === "active") {
    return (
      <>
        <Button
          variant="secondary"
          size={size}
          fullWidth={fullWidth}
          loading={loading}
          onClick={() => setConfirmLeave(true)}
          icon={<Check className="h-3.5 w-3.5" />}
        >
          {t("community.joined")}
        </Button>
        <ConfirmDialog
          open={confirmLeave}
          onClose={() => setConfirmLeave(false)}
          onConfirm={handleLeave}
          loading={loading}
          destructive
          title={t("community.leaveTitle")}
          description={t("community.leaveBody")}
          confirmLabel={t("community.leave")}
        />
      </>
    );
  }

  if (status === "pending") {
    return (
      <>
        <Button
          variant="soft"
          size={size}
          fullWidth={fullWidth}
          loading={loading}
          onClick={() => setConfirmLeave(true)}
          icon={<Clock className="h-3.5 w-3.5" />}
        >
          {t("community.requested")}
        </Button>
        <ConfirmDialog
          open={confirmLeave}
          onClose={() => setConfirmLeave(false)}
          onConfirm={handleLeave}
          loading={loading}
          destructive
          title={t("community.leaveTitle")}
          description={t("community.leaveBody")}
          confirmLabel={t("community.leave")}
        />
      </>
    );
  }

  return (
    <Button
      variant="primary"
      size={size}
      fullWidth={fullWidth}
      loading={loading}
      onClick={handleJoin}
      icon={<UserPlus className="h-3.5 w-3.5" />}
    >
      {community.visibility === "private" ? t("community.request") : t("community.join")}
    </Button>
  );
}

export function LeaveCommunityButton({
  community,
  onLeft,
}: {
  community: Community;
  onLeft?: () => void;
}) {
  const { user } = useAuth();
  const { t } = useI18n();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!user) return null;

  async function leave() {
    setLoading(true);
    try {
      await leaveCommunity(user!.id, community.id);
      setOpen(false);
      toast({ title: t("community.left"), variant: "success" });
      onLeft?.();
    } catch (error) {
      const normalized = normalizeError(error);
      toast({ title: t("community.leaveFailed"), description: t(`error.${normalized.code}` as Parameters<typeof t>[0]), variant: "error" });
      setLoading(false);
    }
  }

  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)} icon={<LogOut className="h-3.5 w-3.5" />}>
        {t("community.leave")}
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={leave}
        loading={loading}
        destructive
        title={t("community.leaveTitle")}
        description={t("community.leaveBody")}
        confirmLabel={t("community.leave")}
      />
    </>
  );
}
