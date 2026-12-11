import { supabase } from "@/lib/supabase/client";
import { normalizeError, AppError } from "@/lib/errors";
import type { Profile, ProfileStats, ProfileSummary, BlockedUser } from "@/types/models";
import { mapProfile, mapProfileSummary, PROFILE_SELECT, PROFILE_SUMMARY_SELECT } from "./mappers";

const SUMMARY_COLUMNS = PROFILE_SUMMARY_SELECT;

export async function getProfileByUsername(username: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select(PROFILE_SELECT)
    .eq("username", username.toLowerCase())
    .maybeSingle();
  if (error) throw normalizeError(error);
  return data ? mapProfile(data as never) : null;
}

export async function getProfileById(id: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select(PROFILE_SELECT)
    .eq("id", id)
    .maybeSingle();
  if (error) throw normalizeError(error);
  return data ? mapProfile(data as never) : null;
}

export async function getProfileStats(userId: string): Promise<ProfileStats> {
  const [followers, following, posts] = await Promise.all([
    supabase
      .from("follows")
      .select("*", { count: "exact", head: true })
      .eq("following_id", userId),
    supabase
      .from("follows")
      .select("*", { count: "exact", head: true })
      .eq("follower_id", userId),
    supabase
      .from("posts")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId),
  ]);

  // Counts may be blocked by RLS on some tables; degrade to zero rather than
  // breaking the whole profile page.
  for (const result of [followers, following, posts]) {
    if (result.error) console.warn("[WADAAG] Profile stat lookup failed", normalizeError(result.error));
  }

  return {
    followers: followers.error ? 0 : followers.count ?? 0,
    following: following.error ? 0 : following.count ?? 0,
    posts: posts.error ? 0 : posts.count ?? 0,
  };
}

export async function updateProfile(
  userId: string,
  input: {
    full_name: string;
    username: string;
    bio: string | null;
    location: string | null;
    website: string | null;
    /** Accepted for backwards compatibility; the live schema has no column. */
    is_private?: boolean;
    avatar_url?: string | null;
    cover_url?: string | null;
    /** Stored locally by I18nProvider; not persisted on the profile yet. */
    language?: "so" | "en";
  },
): Promise<Profile> {
  const { data, error } = await supabase
    .from("profiles")
    .update({
      full_name: input.full_name,
      username: input.username.toLowerCase(),
      bio: input.bio,
      location: input.location,
      website: input.website,
      ...(input.avatar_url !== undefined ? { profile_picture: input.avatar_url } : {}),
      ...(input.cover_url !== undefined ? { cover_photo: input.cover_url } : {}),
    })
    .eq("id", userId)
    .select(PROFILE_SELECT)
    .single();
  if (error) throw normalizeError(error);
  return mapProfile(data as never);
}

export async function getSuggestedUsers(userId: string, limit = 4): Promise<ProfileSummary[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select(SUMMARY_COLUMNS)
    .neq("id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw normalizeError(error);
  return ((data ?? []) as never[]).map((row) => mapProfileSummary(row as never));
}

export async function getBlockedUsers(userId: string): Promise<BlockedUser[]> {
  const { data, error } = await supabase
    .from("blocks")
    .select(
      "blocked_id, created_at, user:profiles!blocks_blocked_id_fkey(id, username, full_name, avatar_url:profile_picture)",
    )
    .eq("blocker_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw normalizeError(error);
  return ((data ?? []) as unknown as Array<{
    blocked_id: string;
    created_at: string;
    user: ProfileSummary;
  }>).map((row) => ({
    blocked_id: row.blocked_id,
    created_at: row.created_at,
    user: mapProfileSummary(row.user as never),
  }));
}

export async function blockUser(blockerId: string, blockedId: string) {
  if (blockerId === blockedId) throw new AppError("validation", "cannot_block_self");
  const { error } = await supabase.from("blocks").insert({ blocker_id: blockerId, blocked_id: blockedId });
  if (error) throw normalizeError(error);

  await Promise.all([
    supabase
      .from("follows")
      .delete()
      .eq("follower_id", blockerId)
      .eq("following_id", blockedId),
    supabase
      .from("follows")
      .delete()
      .eq("follower_id", blockedId)
      .eq("following_id", blockerId),
  ]);
}

export async function unblockUser(blockerId: string, blockedId: string) {
  const { error } = await supabase
    .from("blocks")
    .delete()
    .eq("blocker_id", blockerId)
    .eq("blocked_id", blockedId);
  if (error) throw normalizeError(error);
}

export async function isBlocked(blockerId: string, blockedId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from("blocks")
    .select("blocked_id")
    .eq("blocker_id", blockerId)
    .eq("blocked_id", blockedId)
    .maybeSingle();
  if (error) throw normalizeError(error);
  return Boolean(data);
}

export async function saveLanguagePreference(_userId: string, _language: "so" | "en") {
  // The live schema has no language column. I18nProvider persists the choice in
  // localStorage; this function remains as the seam for a future server column.
}
