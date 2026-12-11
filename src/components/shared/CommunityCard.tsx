import { Link } from "react-router-dom";
import { Lock, Users } from "lucide-react";
import type { Community } from "@/types/models";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { useI18n } from "@/i18n/I18nProvider";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";

export function CommunityCard({
  community,
  action,
  className,
}: {
  community: Community;
  action?: React.ReactNode;
  className?: string;
}) {
  const { t, language } = useI18n();

  return (
    <article className={cn("surface flex flex-col overflow-hidden", className)}>
      <Link to={`/c/${community.slug}`} className="relative block h-20 overflow-hidden bg-brand-950">
        {community.cover_url ? (
          <img
            src={community.cover_url}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="absolute inset-0" aria-hidden="true">
            <svg className="h-full w-full" viewBox="0 0 320 80" preserveAspectRatio="xMidYMid slice">
              <rect width="320" height="80" fill="#071A17" />
              <circle cx="268" cy="12" r="62" fill="#0B5F59" opacity="0.75" />
              <circle cx="300" cy="70" r="54" fill="#36E0B5" opacity="0.18" />
              <circle cx="42" cy="92" r="46" fill="#B8D8C8" opacity="0.14" />
              <path d="M0 64c44-22 80-22 124 0s76 20 118-2 56-20 78-8v26H0Z" fill="#0B5F59" opacity="0.35" />
            </svg>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-brand-950/30 to-transparent" />
      </Link>

      <div className="relative px-4 pb-4 pt-0">
        <div className="-mt-6 mb-2 flex items-end justify-between gap-2">
          <Link to={`/c/${community.slug}`} className="rounded-2xl ring-4 ring-paper">
            <Avatar
              src={community.avatar_url}
              name={community.name}
              size="lg"
              className="rounded-2xl"
            />
          </Link>
          {action && <div className="pb-1">{action}</div>}
        </div>

        <Link to={`/c/${community.slug}`} className="block">
          <h3 className="truncate text-sm font-extrabold text-brand-950 hover:underline">
            {community.name}
          </h3>
        </Link>

        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <Badge
            tone={community.visibility === "private" ? "muted" : "brand"}
            icon={community.visibility === "private" ? <Lock className="h-3 w-3" /> : <Users className="h-3 w-3" />}
          >
            {community.visibility === "private" ? t("common.private") : t("common.public")}
          </Badge>
          <span className="text-[0.6875rem] font-semibold text-muted">
            {community.member_count === 1
              ? t("community.memberCountOne")
              : t("community.membersCount", { count: formatNumber(community.member_count, language) })}
          </span>
        </div>

        {community.description && (
          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">{community.description}</p>
        )}
      </div>
    </article>
  );
}
