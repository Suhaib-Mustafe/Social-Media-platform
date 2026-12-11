import { useCallback, useEffect, useRef, useState } from "react";
import { getUnreadNotificationCount } from "@/services/notifications.service";

export const NOTIFICATIONS_CHANGED_EVENT = "wadaag:notifications-changed";

export function notifyUnreadChanged() {
  window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT));
}

/**
 * Supabase Realtime is not assumed to be enabled on the project. Notifications
 * therefore use a conservative 30s poll plus a local event when the user reads
 * or deletes a notification in this tab. Real-time can replace the interval
 * once the backend channel is verified.
 */
export function useUnreadNotifications(meId: string | null) {
  const [count, setCount] = useState(0);
  const mounted = useRef(true);

  const refresh = useCallback(async () => {
    if (!meId) {
      setCount(0);
      return;
    }
    try {
      const next = await getUnreadNotificationCount(meId);
      if (mounted.current) setCount(next);
    } catch {
      // A badge failure must never break navigation.
    }
  }, [meId]);

  useEffect(() => {
    mounted.current = true;
    void refresh();

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 30_000);

    const onChange = () => void refresh();
    const onVisibility = () => {
      if (document.visibilityState === "visible") void refresh();
    };

    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, onChange);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      mounted.current = false;
      window.clearInterval(interval);
      window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, onChange);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refresh]);

  return { count, refresh, setCount };
}
