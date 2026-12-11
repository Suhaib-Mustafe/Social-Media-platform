import { Link } from "react-router-dom";
import {
  AtSign,
  Heart,
  MessageCircle,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import type { Notification } from "@/types/models";
import { Avatar } from "@/components/ui/Avatar";
import { useI18n } from "@/i18n/I18nProvider";
import { cn } from "@/lib/cn";
import { RelativeTime } from "@/components/shared/RelativeTime";
import type { TranslationKey } from "@/i18n/translations";

const typeConfig: Record<
  Notification["type"],
  { icon: typeof Heart; body: TranslationKey; tone: string }
> = {
  follow: { icon: UserPlus, body: "notifications.followBody", tone: "bg-sage-soft text-brand-800" },
  follow_request: {
    icon: UserPlus,
    body: "notifications.followRequestBody",
    tone: "bg-amber-50 text-amber-800",
  },
  follow_accepted: {
    icon: UserCheck,
    body: "notifications.followAcceptedBody",
    tone: "bg-accent-soft text-accent-ink",
  },
  post_like: { icon: Heart, body: "notifications.likeBody", tone: "bg-rose-50 text-rose-700" },
  comment: {
    icon: MessageCircle,
    body: "notifications.commentBody",
    tone: "bg-sage-soft text-brand-800",
  },
  reply: {
    icon: MessageCircle,
    body: "notifications.replyBody",
    tone: "bg-sage-soft text-brand-800",
  },
  mention: { icon: AtSign, body: "notifications.mentionBody", tone: "bg-accent-soft text-accent-ink" },
  community_join: {
    icon: Users,
    body: "notifications.communityJoinBody",
    tone: "bg-brand-100 text-brand-800",
  },
  community_request: {
    icon: Users,
    body: "notifications.communityRequestBody",
    tone: "bg-amber-50 text-amber-800",
  },
  community_approved: {
    icon: Users,
    body: "notifications.communityApprovedBody",
    tone: "bg-accent-soft text-accent-ink",
  },
  community_rejected: {
    icon: Users,
    body: "notifications.communityRejectedBody",
    tone: "bg-danger-soft text-danger",
  },
};

function targetFor(notification: Notification): string {
  if (notification.entity_type === "post" && notification.entity_id) {
    return `/post/${notification.entity_id}`;
  }
  if (notification.entity_type === "community") return "/communities";
  if (notification.actor) return `/u/${notification.actor.username}`;
  return "/notifications";
}

export function NotificationItem({
  notification,
  onRead,
  onDelete,
}: {
  notification: Notification;
  onRead: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const { t } = useI18n();
  const config = typeConfig[notification.type];
  const Icon = config.icon;
  const actorName = notification.actor?.full_name || t("common.unknown");

  return (
    <div
      className={cn(
        "group relative flex items-start gap-3 rounded-xl border px-3 py-3 transition-colors",
        notification.read
          ? "border-transparent bg-transparent hover:bg-cream/70"
          : "border-brand-800/10 bg-sage-soft/45 hover:bg-sage-soft/70",
      )}
    >
      <div className="relative shrink-0">
        {notification.actor ? (
          <Avatar
            src={notification.actor.avatar_url}
            name={notification.actor.full_name}
            username={notification.actor.username}
            size="md"
          />
        ) : (
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-sage-soft text-brand-800">
            <Users className="h-5 w-5" />
          </span>
        )}
        <span
          className={cn(
            "absolute -bottom-1 -right-1 flex h-5.5 w-5.5 items-center justify-center rounded-full ring-2 ring-paper",
            config.tone,
          )}
        >
          <Icon className="h-3 w-3" aria-hidden="true" />
        </span>
      </div>

      <Link
        to={targetFor(notification)}
        onClick={() => {
          if (!notification.read) onRead(notification.id);
        }}
        className="min-w-0 flex-1 py-0.5"
      >
        <p className="text-[0.8125rem] leading-snug text-brand-950">
          <span className="font-extrabold">{actorName}</span>{" "}
          <span className="text-muted">{t(config.body)}</span>
        </p>
        <div className="mt-1 flex items-center gap-2 text-[0.6875rem] text-subtle">
          <RelativeTime value={notification.created_at} />
          {!notification.read && (
            <span className="flex items-center gap-1 font-bold text-brand-700">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-700" />
              {t("notifications.unread")}
            </span>
          )}
        </div>
      </Link>

      <button
        type="button"
        onClick={() => onDelete(notification.id)}
        aria-label={t("notifications.delete")}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-subtle opacity-0 transition hover:bg-danger-soft hover:text-danger focus-visible:opacity-100 group-hover:opacity-100 max-sm:opacity-100"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
