import { useState } from "react";
import { Check, Clock, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/features/auth/AuthProvider";
import { normalizeError } from "@/lib/errors";
import { useI18n } from "@/i18n/I18nProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { followUser, unfollowUser, type FollowRelationship } from "@/services/relationships.service";

interface FollowButtonProps {
  targetId: string;
  targetUsername: string;
  targetIsPrivate: boolean;
  initialStatus?: FollowRelationship;
  size?: "sm" | "md";
  fullWidth?: boolean;
  onChanged?: (status: FollowRelationship) => void;
}

export function FollowButton({
  targetId,
  targetUsername,
  targetIsPrivate,
  initialStatus = "none",
  size = "sm",
  fullWidth,
  onChanged,
}: FollowButtonProps) {
  const { user } = useAuth();
  const { t } = useI18n();
  const { toast } = useToast();
  const [status, setStatus] = useState<FollowRelationship>(initialStatus);
  const [loading, setLoading] = useState(false);

  if (!user || user.id === targetId) return null;

  async function handleClick() {
    if (!user || loading) return;
    setLoading(true);
    const previous = status;
    try {
      if (status === "none") {
        const next = await followUser(user.id, targetId, targetIsPrivate);
        setStatus(next);
        onChanged?.(next);
        toast({ title: t("profile.following"), variant: "success" });
      } else {
        await unfollowUser(user.id, targetId);
        setStatus("none");
        onChanged?.("none");
        toast({ title: t("profile.unfollow"), variant: "success" });
      }
    } catch (error) {
      setStatus(previous);
      const normalized = normalizeError(error);
      toast({
        title: t("profile.followFailed"),
        description: t(`error.${normalized.code}` as Parameters<typeof t>[0]),
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  }

  if (status === "accepted") {
    return (
      <Button
        variant="secondary"
        size={size}
        fullWidth={fullWidth}
        loading={loading}
        onClick={handleClick}
        icon={<Check className="h-3.5 w-3.5" />}
        aria-label={`${t("profile.unfollow")} @${targetUsername}`}
      >
        {t("profile.following")}
      </Button>
    );
  }

  if (status === "pending") {
    return (
      <Button
        variant="soft"
        size={size}
        fullWidth={fullWidth}
        loading={loading}
        onClick={handleClick}
        icon={<Clock className="h-3.5 w-3.5" />}
      >
        {t("profile.requested")}
      </Button>
    );
  }

  return (
    <Button
      variant="primary"
      size={size}
      fullWidth={fullWidth}
      loading={loading}
      onClick={handleClick}
      icon={<UserPlus className="h-3.5 w-3.5" />}
    >
      {t("profile.follow")}
    </Button>
  );
}
