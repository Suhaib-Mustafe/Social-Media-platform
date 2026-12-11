import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, BellOff, CheckCheck, Settings } from "lucide-react";
import type { Notification } from "@/types/models";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useInfiniteItems } from "@/hooks/useInfiniteItems";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";
import { notifyUnreadChanged } from "@/hooks/useUnreadNotifications";
import {
  deleteNotification,
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/services/notifications.service";
import { normalizeError } from "@/lib/errors";
import { PageHeader } from "@/components/ui/PageHeader";
import { Tabs } from "@/components/ui/Tabs";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { ListSkeleton } from "@/components/ui/LoadingSkeleton";
import { useToast } from "@/components/ui/ToastProvider";
import { NotificationItem } from "@/components/shared/NotificationItem";

type Filter = "all" | "unread";

export function NotificationsPage() {
  const { profile } = useAuth();
  const { t } = useI18n();
  const { toast } = useToast();
  const [filter, setFilter] = useState<Filter>("all");
  const [markingAll, setMarkingAll] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  useDocumentTitle(t("notifications.title"));

  const notifications = useInfiniteItems<Notification>(
    (cursor) =>
      profile
        ? getNotifications({ meId: profile.id, unreadOnly: filter === "unread", cursor })
        : Promise.resolve({ items: [], nextCursor: null }),
    `${profile?.id ?? "anon"}:${filter}`,
  );

  useInfiniteScroll(
    sentinelRef,
    () => void notifications.loadMore(),
    notifications.hasMore && !notifications.loadingMore,
  );

  async function handleRead(id: string) {
    const target = notifications.items.find((item) => item.id === id);
    if (!target || target.read) return;
    notifications.updateItem((item) => item.id === id, (item) => ({ ...item, read: true }));
    notifyUnreadChanged();
    try {
      await markNotificationRead(id);
      if (filter === "unread") {
        notifications.removeItem((item) => item.id === id);
      }
      toast({ title: t("notifications.markedRead"), variant: "success" });
    } catch (error) {
      notifications.updateItem((item) => item.id === id, (item) => ({ ...item, read: false }));
      notifyUnreadChanged();
      const normalized = normalizeError(error);
      toast({
        title: t("notifications.error"),
        description: t(`error.${normalized.code}` as Parameters<typeof t>[0]),
        variant: "error",
      });
    }
  }

  async function handleDelete(id: string) {
    const target = notifications.items.find((item) => item.id === id);
    notifications.removeItem((item) => item.id === id);
    notifyUnreadChanged();
    try {
      await deleteNotification(id);
      toast({ title: t("notifications.deleted"), variant: "success" });
    } catch (error) {
      if (target) notifications.prependItem(target);
      notifyUnreadChanged();
      const normalized = normalizeError(error);
      toast({
        title: t("notifications.error"),
        description: t(`error.${normalized.code}` as Parameters<typeof t>[0]),
        variant: "error",
      });
    }
  }

  async function markAllRead() {
    if (!profile || markingAll) return;
    setMarkingAll(true);
    try {
      await markAllNotificationsRead(profile.id);
      if (filter === "unread") {
        notifications.setItems([]);
      } else {
        notifications.setItems((current) => current.map((item) => ({ ...item, read: true })));
      }
      notifyUnreadChanged();
      toast({ title: t("notifications.markedAllRead"), variant: "success" });
    } catch (error) {
      const normalized = normalizeError(error);
      toast({
        title: t("notifications.error"),
        description: t(`error.${normalized.code}` as Parameters<typeof t>[0]),
        variant: "error",
      });
    } finally {
      setMarkingAll(false);
    }
  }

  const unreadInView = notifications.items.some((item) => !item.read);

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow={t("app.tagline")}
        title={t("notifications.title")}
        description={t("notifications.subtitle")}
        action={
          <div className="flex items-center gap-2">
            <Link
              to="/settings?tab=notifications"
              aria-label={t("notifications.managePreferences")}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-paper text-muted transition hover:border-line-strong hover:text-brand-950"
            >
              <Settings className="h-4 w-4" />
            </Link>
            <Button
              variant="secondary"
              size="sm"
              disabled={!unreadInView || markingAll}
              loading={markingAll}
              icon={<CheckCheck className="h-4 w-4" />}
              onClick={markAllRead}
            >
              {t("notifications.markAllRead")}
            </Button>
          </div>
        }
      />

      <Tabs
        ariaLabel={t("notifications.title")}
        value={filter}
        onChange={setFilter}
        items={[
          { value: "all", label: t("notifications.filterAll") },
          { value: "unread", label: t("notifications.filterUnread") },
        ]}
      />

      {notifications.loading ? (
        <div className="surface p-3">
          <ListSkeleton rows={6} />
        </div>
      ) : notifications.error ? (
        <ErrorState
          error={notifications.error}
          onRetry={() => void notifications.refresh()}
          title={t("notifications.error")}
        />
      ) : notifications.items.length === 0 ? (
        <div className="surface">
          <EmptyState
            icon={filter === "unread" ? <BellOff className="h-5 w-5" /> : <Bell className="h-5 w-5" />}
            title={filter === "unread" ? t("notifications.allRead") : t("notifications.emptyTitle")}
            description={
              filter === "unread" ? t("notifications.emptyFilter") : t("notifications.emptyBody")
            }
          />
        </div>
      ) : (
        <div className="surface space-y-1 p-2 sm:p-3">
          {notifications.items.map((notification) => (
            <NotificationItem
              key={notification.id}
              notification={notification}
              onRead={handleRead}
              onDelete={handleDelete}
            />
          ))}

          <div ref={sentinelRef} aria-hidden="true" className="h-1" />

          {notifications.moreError && (
            <ErrorState
              compact
              error={notifications.moreError}
              onRetry={() => void notifications.loadMore()}
            />
          )}

          {notifications.hasMore && (
            <div className="flex justify-center py-3">
              <Button
                variant="secondary"
                size="sm"
                loading={notifications.loadingMore}
                onClick={() => void notifications.loadMore()}
              >
                {t("common.loadMore")}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
