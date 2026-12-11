import { Link } from "react-router-dom";
import { Lock } from "lucide-react";
import type { ProfileSummary } from "@/types/models";
import { Avatar } from "@/components/ui/Avatar";
import { useI18n } from "@/i18n/I18nProvider";

export function UserCard({
  user,
  action,
  compact,
  subtitle,
}: {
  user: ProfileSummary;
  action?: React.ReactNode;
  compact?: boolean;
  subtitle?: React.ReactNode;
}) {
  const { t } = useI18n();
  return (
    <div className="flex items-center gap-3 py-2">
      <Link to={`/u/${user.username}`} className="shrink-0">
        <Avatar
          src={user.avatar_url}
          name={user.full_name}
          username={user.username}
          size={compact ? "sm" : "md"}
        />
      </Link>
      <div className="min-w-0 flex-1">
        <Link
          to={`/u/${user.username}`}
          className="flex items-center gap-1 truncate text-[0.8125rem] font-extrabold text-brand-950 hover:underline"
        >
          <span className="truncate">{user.full_name}</span>
          {user.is_private && (
            <Lock className="h-3 w-3 shrink-0 text-subtle" aria-label={t("profile.privateBadge")} />
          )}
        </Link>
        <p className="truncate text-xs text-muted">@{user.username}</p>
        {subtitle && <div className="mt-0.5 text-[0.6875rem] text-muted">{subtitle}</div>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
