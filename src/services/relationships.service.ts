import { supabase } from "@/lib/supabase/client";
import { normalizeError } from "@/lib/errors";
import type { FollowEdge, ProfileSummary } from "@/types/models";
import { mapProfileSummary } from "./mappers";

const FOLLOW_PROFILE_COLUMNS =
  "id, username, full_name, avatar_url:profile_picture";
const EDGE_LIMIT = 100;

export type FollowRelationship = "none" | "pending" | "accepted";

export interface FollowState {
  outgoing: FollowRelationship;
  followsMe: boolean;
}

export async function getFollowState(meId: string, targetId: string): Promise<FollowState> {
  if (meId === targetId) return { outgoing: "none", followsMe: false };

  const [outgoing, incoming] = await Promise.all([
    supabase
      .from("follows")
      .select("follower_id")
      .eq("follower_id", meId)
      .eq("following_id", targetId)
      .maybeSingle(),
    supabase
      .from("follows")
      .select("follower_id")
      .eq("follower_id", targetId)
      .eq("following_id", meId)
      .maybeSingle(),
  ]);

  const error = outgoing.error ?? incoming.error;
  if (error) throw normalizeError(error);

  return {
    outgoing: outgoing.data ? "accepted" : "none",
    followsMe: Boolean(incoming.data),
  };
}

export async function followUser(meId: string, targetId: string, _targetIsPrivate: boolean) {
  const { error } = await supabase.from("follows").insert({
    follower_id: meId,
    following_id: targetId,
  });
  if (error) throw normalizeError(error);
  return "accepted" as const;
}

export async function unfollowUser(meId: string, targetId: string) {
  const { error } = await supabase
    .from("follows")
    .delete()
    .eq("follower_id", meId)
    .eq("following_id", targetId);
  if (error) throw normalizeError(error);
}

export async function acceptFollowRequest(_meId: string, _requesterId: string) {
  // The live schema accepts follows directly and has no status column, so
  // there is nothing to accept. Kept for callers compiled against the contract.
}

export async function rejectFollowRequest(meId: string, requesterId: string) {
  return unfollowUser(requesterId, meId);
}

export async function getPendingFollowRequests(_meId: string): Promise<FollowEdge[]> {
  return [];
}

export async function getFollowers(userId: string): Promise<FollowEdge[]> {
  const { data, error } = await supabase
    .from("follows")
    .select(`created_at, follower:profiles!follows_follower_id_fkey(${FOLLOW_PROFILE_COLUMNS})`)
    .eq("following_id", userId)
    .order("created_at", { ascending: false })
    .limit(EDGE_LIMIT);

  if (error) throw normalizeError(error);
  return ((data ?? []) as unknown as Array<{
    created_at: string;
    follower: ProfileSummary;
  }>).map((row) => ({
    user: mapProfileSummary(row.follower as never),
    status: "accepted",
    created_at: row.created_at,
  }));
}

export async function getFollowing(userId: string): Promise<FollowEdge[]> {
  const { data, error } = await supabase
    .from("follows")
    .select(`created_at, following:profiles!follows_following_id_fkey(${FOLLOW_PROFILE_COLUMNS})`)
    .eq("follower_id", userId)
    .order("created_at", { ascending: false })
    .limit(EDGE_LIMIT);

  if (error) throw normalizeError(error);
  return ((data ?? []) as unknown as Array<{
    created_at: string;
    following: ProfileSummary;
  }>).map((row) => ({
    user: mapProfileSummary(row.following as never),
    status: "accepted",
    created_at: row.created_at,
  }));
}

export async function getOutgoingFollowStatuses(
  meId: string,
  targetIds: string[],
): Promise<Map<string, FollowRelationship>> {
  if (targetIds.length === 0) return new Map();
  const { data, error } = await supabase
    .from("follows")
    .select("following_id")
    .eq("follower_id", meId)
    .in("following_id", targetIds);

  if (error) throw normalizeError(error);
  return new Map((data ?? []).map((row) => [row.following_id, "accepted" as const]));
}

export async function getFollowedIds(meId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from("follows")
    .select("following_id")
    .eq("follower_id", meId);
  if (error) throw normalizeError(error);
  return (data ?? []).map((row) => row.following_id);
}
