import { supabase } from "@/lib/supabase/client";
import { normalizeError } from "@/lib/errors";
import type { Hashtag, ProfileSummary } from "@/types/models";
import { searchPublicPosts, getPostsByHashtag } from "./posts.service";
import { getCommunities } from "./communities.service";
import { mapProfileSummary, type RawProfile } from "./mappers";

interface HashtagRow {
  id: string;
  name: string;
  count: number | null;
}

function mapHashtag(row: HashtagRow): Hashtag {
  return {
    id: row.id,
    tag: row.name,
    post_count: row.count ?? 0,
  };
}

export async function searchPeople(query: string, meId: string, limit = 20): Promise<ProfileSummary[]> {
  const term = query.trim();
  if (!term) return [];
  const clean = term.startsWith("@") ? term.slice(1) : term;

  const { data, error } = await supabase
    .from("profiles")
    .select("id, username, full_name, avatar_url:profile_picture")
    .neq("id", meId)
    .or(`username.ilike.%${clean}%,full_name.ilike.%${clean}%`)
    .order("username", { ascending: true })
    .limit(limit);

  if (error) throw normalizeError(error);
  return ((data ?? []) as RawProfile[]).map(mapProfileSummary);
}

export async function searchHashtags(query: string, limit = 20): Promise<Hashtag[]> {
  const term = query.trim().replace(/^#/, "");
  if (!term) return [];

  const { data, error } = await supabase
    .from("hashtags")
    .select("id, name, count")
    .ilike("name", `%${term}%`)
    .order("name", { ascending: true })
    .limit(limit);

  if (error) throw normalizeError(error);
  return ((data ?? []) as HashtagRow[]).map(mapHashtag);
}

export async function searchPosts(query: string, meId: string, limit = 20) {
  return searchPublicPosts(query, meId, limit);
}

export async function searchCommunities(query: string, meId: string, limit = 12) {
  const result = await getCommunities({ meId, search: query, limit });
  return result.items;
}

export async function getPostsForHashtag(tag: string, meId: string, limit = 20) {
  return getPostsByHashtag(tag, meId, limit);
}

export async function getRecentHashtags(limit = 5): Promise<Hashtag[]> {
  // `hashtags` keeps a denormalized `count`; there is no `created_at` column
  // in the live schema, so trending is ordered by usage.
  const { data, error } = await supabase
    .from("hashtags")
    .select("id, name, count")
    .order("count", { ascending: false })
    .limit(limit);

  if (error) throw normalizeError(error);
  return ((data ?? []) as HashtagRow[]).map(mapHashtag);
}
