import { supabase } from "@/lib/supabase/client";
import { normalizeError } from "@/lib/errors";
import type { Notification, NotificationPreferences } from "@/types/models";
import type { NotificationRow } from "@/types/database";
import { mapProfileSummary, type RawProfile } from "./mappers";

interface NotificationQueryRow extends NotificationRow {
  actor: RawProfile | null;
}

const NOTIFICATION_SELECT = `
  id, user_id, actor_id, type, entity_type, entity_id, read, created_at,
  actor:profiles!notifications_actor_id_fkey(id, username, full_name, avatar_url:profile_picture)
`;

const PAGE_SIZE = 30;

function mapNotification(row: NotificationQueryRow): Notification {
  return {
    id: row.id,
    type: row.type,
    actor: row.actor ? mapProfileSummary(row.actor) : null,
    entity_type: row.entity_type,
    entity_id: row.entity_id,
    read: row.read,
    created_at: row.created_at,
  };
}

export async function getNotifications(options: {
  meId: string;
  unreadOnly?: boolean;
  cursor?: string | null;
  limit?: number;
}): Promise<{ items: Notification[]; nextCursor: string | null }> {
  const limit = options.limit ?? PAGE_SIZE;
  let query = supabase
    .from("notifications")
    .select<string, NotificationQueryRow>(NOTIFICATION_SELECT)
    .eq("user_id", options.meId);

  if (options.unreadOnly) query = query.eq("read", false);
  if (options.cursor) query = query.lt("created_at", options.cursor);

  const { data, error } = await query
    .order("created_at", { ascending: false })
    .limit(limit + 1);

  if (error) throw normalizeError(error);

  const rows = (data ?? []) as NotificationQueryRow[];
  const hasMore = rows.length > limit;
  const pageRows = hasMore ? rows.slice(0, limit) : rows;

  return {
    items: pageRows.map(mapNotification),
    nextCursor: hasMore ? pageRows[pageRows.length - 1]?.created_at ?? null : null,
  };
}

export async function getUnreadNotificationCount(meId: string): Promise<number> {
  const { count, error } = await supabase
    .from("notifications")
    .select("*", { count: "exact", head: true })
    .eq("user_id", meId)
    .eq("read", false);
  if (error) throw normalizeError(error);
  return count ?? 0;
}

export async function markNotificationRead(notificationId: string) {
  const { error } = await supabase.from("notifications").update({ read: true }).eq("id", notificationId);
  if (error) throw normalizeError(error);
}

export async function markAllNotificationsRead(meId: string) {
  const { error } = await supabase
    .from("notifications")
    .update({ read: true })
    .eq("user_id", meId)
    .eq("read", false);
  if (error) throw normalizeError(error);
}

export async function deleteNotification(notificationId: string) {
  const { error } = await supabase.from("notifications").delete().eq("id", notificationId);
  if (error) throw normalizeError(error);
}

export async function getNotificationPreferences(meId: string): Promise<NotificationPreferences> {
  const { data, error } = await supabase
    .from("notification_preferences")
    .select("*")
    .eq("user_id", meId)
    .maybeSingle();

  if (error) throw normalizeError(error);
  if (!data) {
    return {
      follows: true,
      likes: true,
      comments: true,
      mentions: true,
      communities: true,
      follow_requests: true,
    };
  }

  return {
    follows: data.follows,
    likes: data.likes,
    comments: data.comments,
    mentions: data.mentions,
    communities: data.communities,
    follow_requests: data.follow_requests,
  };
}

export async function saveNotificationPreferences(
  meId: string,
  preferences: NotificationPreferences,
) {
  const { error } = await supabase.from("notification_preferences").upsert(
    {
      user_id: meId,
      follows: preferences.follows,
      likes: preferences.likes,
      comments: preferences.comments,
      mentions: preferences.mentions,
      communities: preferences.communities,
      follow_requests: preferences.follow_requests,
    },
    { onConflict: "user_id" },
  );
  if (error) throw normalizeError(error);
}
