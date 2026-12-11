import { supabase } from "@/lib/supabase/client";
import { AppError, normalizeError } from "@/lib/errors";
import type {
  Community,
  CommunityMember,
  Paginated,
  ProfileSummary,
} from "@/types/models";
import type { CommunityRole, CommunityVisibility } from "@/types/database";
import { mapCommunityBase, mapProfileSummary, type RawCommunity } from "./mappers";
import { uploadFile } from "./storage.service";

interface CommunityQueryRow extends RawCommunity {
  members: Array<{ count: number }> | null;
}

const COMMUNITY_SELECT = `
  id, owner_id, name, slug, description, privacy, profile_picture, cover_photo, created_at, updated_at,
  members:community_members(count)
`;

const PAGE_SIZE = 12;

function mapCommunity(
  row: CommunityQueryRow,
  role: CommunityRole | null = null,
  membershipStatus: Community["membership_status"] = null,
): Community {
  const community = mapCommunityBase(row, row.members?.[0]?.count ?? 0);
  return { ...community, role, membership_status: membershipStatus };
}

async function attachMemberships(communities: Community[], meId: string | null): Promise<Community[]> {
  if (!meId || communities.length === 0) return communities;
  const { data, error } = await supabase
    .from("community_members")
    .select("community_id, role")
    .eq("user_id", meId)
    .in("community_id", communities.map((community) => community.id));

  if (error) {
    console.warn("[WADAAG] Community membership lookup failed", normalizeError(error));
    return communities;
  }
  const membership = new Map(
    (data ?? []).map((row) => [row.community_id, { role: row.role as CommunityRole }]),
  );

  return communities.map((community) => {
    const entry = membership.get(community.id);
    return {
      ...community,
      role: entry?.role ?? null,
      membership_status: entry ? "active" : null,
    };
  });
}

export async function getCommunities(options: {
  meId: string;
  search?: string;
  onlyJoined?: boolean;
  cursor?: string | null;
  limit?: number;
}): Promise<Paginated<Community>> {
  const limit = options.limit ?? PAGE_SIZE;

  if (options.onlyJoined) {
    const { data: memberships, error: membershipError } = await supabase
      .from("community_members")
      .select("community_id")
      .eq("user_id", options.meId);
    if (membershipError) throw normalizeError(membershipError);
    const ids = (memberships ?? []).map((row) => row.community_id);
    if (ids.length === 0) return { items: [], nextCursor: null };

    let joinedQuery = supabase
      .from("communities")
      .select<string, CommunityQueryRow>(COMMUNITY_SELECT)
      .in("id", ids);

    if (options.search?.trim()) {
      joinedQuery = joinedQuery.or(
        `name.ilike.%${options.search.trim()}%,description.ilike.%${options.search.trim()}%`,
      );
    }

    const { data, error } = await joinedQuery.order("created_at", { ascending: false });
    if (error) throw normalizeError(error);
    return {
      items: await attachMemberships(
        ((data ?? []) as CommunityQueryRow[]).map((row) => mapCommunity(row)),
        options.meId,
      ),
      nextCursor: null,
    };
  }

  let query = supabase.from("communities").select<string, CommunityQueryRow>(COMMUNITY_SELECT);
  if (options.search?.trim()) {
    query = query.or(`name.ilike.%${options.search.trim()}%,description.ilike.%${options.search.trim()}%`);
  }
  if (options.cursor) query = query.lt("created_at", options.cursor);

  const { data, error } = await query
    .order("created_at", { ascending: false })
    .limit(limit + 1);

  if (error) throw normalizeError(error);

  const rows = (data ?? []) as CommunityQueryRow[];
  const hasMore = rows.length > limit;
  const pageRows = hasMore ? rows.slice(0, limit) : rows;

  return {
    items: await attachMemberships(pageRows.map((row) => mapCommunity(row)), options.meId),
    nextCursor: hasMore ? pageRows[pageRows.length - 1]?.created_at ?? null : null,
  };
}

export async function getCommunityBySlug(slug: string, meId: string | null): Promise<Community | null> {
  const { data, error } = await supabase
    .from("communities")
    .select<string, CommunityQueryRow>(COMMUNITY_SELECT)
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw normalizeError(error);
  if (!data) return null;
  const [community] = await attachMemberships([mapCommunity(data as CommunityQueryRow)], meId);
  return community ?? null;
}

export async function createCommunity(input: {
  ownerId: string;
  name: string;
  slug: string;
  description: string;
  visibility: CommunityVisibility;
  avatar?: File | null;
  cover?: File | null;
}): Promise<Community> {
  let avatarUrl: string | null = null;
  let coverUrl: string | null = null;

  if (input.avatar) {
    avatarUrl = (await uploadFile("community-media", input.ownerId, input.avatar, {
      maxBytes: 5 * 1024 * 1024,
    })).url;
  }
  if (input.cover) {
    coverUrl = (await uploadFile("community-media", input.ownerId, input.cover, {
      maxBytes: 5 * 1024 * 1024,
    })).url;
  }

  const { data, error } = await supabase
    .from("communities")
    .insert({
      owner_id: input.ownerId,
      name: input.name.trim(),
      slug: input.slug.trim(),
      description: input.description.trim() || null,
      privacy: input.visibility,
      profile_picture: avatarUrl,
      cover_photo: coverUrl,
    })
    .select<string, CommunityQueryRow>(COMMUNITY_SELECT)
    .single();

  if (error) {
    const normalized = normalizeError(error);
    if (normalized.code === "duplicate") throw new AppError("duplicate", "slug_taken");
    throw normalized;
  }

  const { error: memberError } = await supabase.from("community_members").insert({
    community_id: data.id,
    user_id: input.ownerId,
    role: "owner",
  });

  if (memberError) {
    await supabase.from("communities").delete().eq("id", data.id);
    throw normalizeError(memberError);
  }

  return mapCommunity(data as CommunityQueryRow, "owner", "active");
}

export async function updateCommunity(input: {
  communityId: string;
  meId: string;
  name: string;
  slug: string;
  description: string;
  visibility: CommunityVisibility;
  avatar?: File | null;
  cover?: File | null;
}): Promise<Community> {
  const patch: Record<string, unknown> = {
    name: input.name.trim(),
    slug: input.slug.trim(),
    description: input.description.trim() || null,
    privacy: input.visibility,
  };

  if (input.avatar) {
    patch.profile_picture = (
      await uploadFile("community-media", input.meId, input.avatar, { maxBytes: 5 * 1024 * 1024 })
    ).url;
  }
  if (input.cover) {
    patch.cover_photo = (
      await uploadFile("community-media", input.meId, input.cover, { maxBytes: 5 * 1024 * 1024 })
    ).url;
  }

  const { data, error } = await supabase
    .from("communities")
    .update(patch)
    .eq("id", input.communityId)
    .select<string, CommunityQueryRow>(COMMUNITY_SELECT)
    .single();

  if (error) {
    const normalized = normalizeError(error);
    if (normalized.code === "duplicate") throw new AppError("duplicate", "slug_taken");
    throw normalized;
  }

  const [community] = await attachMemberships([mapCommunity(data as CommunityQueryRow)], input.meId);
  return community;
}

export async function deleteCommunity(communityId: string) {
  const { error } = await supabase.from("communities").delete().eq("id", communityId);
  if (error) throw normalizeError(error);
}

export async function joinCommunity(meId: string, community: Community) {
  if (community.visibility === "private") {
    const { error } = await supabase.from("community_join_requests").insert({
      community_id: community.id,
      user_id: meId,
    });
    if (error) throw normalizeError(error);
    return "pending" as const;
  }

  const { error } = await supabase.from("community_members").insert({
    community_id: community.id,
    user_id: meId,
    role: "member",
  });
  if (error) throw normalizeError(error);
  return "active" as const;
}

export async function leaveCommunity(meId: string, communityId: string) {
  const { error } = await supabase
    .from("community_members")
    .delete()
    .eq("community_id", communityId)
    .eq("user_id", meId);
  if (error) throw normalizeError(error);
}

export async function getCommunityMembers(options: {
  communityId: string;
  status: "active" | "pending";
}): Promise<CommunityMember[]> {
  if (options.status === "pending") {
    const { data, error } = await supabase
      .from("community_join_requests")
      .select(
        "created_at, user:profiles!community_join_requests_user_id_fkey(id, username, full_name, avatar_url:profile_picture)",
      )
      .eq("community_id", options.communityId);

    if (error) {
      console.warn("[WADAAG] Join request lookup failed", normalizeError(error));
      return [];
    }

    return ((data ?? []) as unknown as Array<{
      created_at: string;
      user: ProfileSummary;
    }>).map((row) => ({
      user: mapProfileSummary(row.user as never),
      role: "member" as const,
      status: "pending" as const,
      joined_at: row.created_at,
    }));
  }

  const { data, error } = await supabase
    .from("community_members")
    .select(
      "role, joined_at, user:profiles!community_members_user_id_fkey(id, username, full_name, avatar_url:profile_picture)",
    )
    .eq("community_id", options.communityId)
    .order("joined_at", { ascending: true })
    .limit(200);

  if (error) throw normalizeError(error);
  return ((data ?? []) as unknown as Array<{
    role: CommunityRole;
    joined_at: string;
    user: ProfileSummary;
  }>).map((row) => ({
    user: mapProfileSummary(row.user as never),
    role: row.role,
    status: "active" as const,
    joined_at: row.joined_at,
  }));
}

export async function setMembershipStatus(
  communityId: string,
  userId: string,
  status: "active" | "pending",
) {
  if (status === "pending") {
    await supabase
      .from("community_members")
      .delete()
      .eq("community_id", communityId)
      .eq("user_id", userId);
    const { error } = await supabase.from("community_join_requests").insert({
      community_id: communityId,
      user_id: userId,
    });
    if (error) throw normalizeError(error);
    return;
  }

  const { error } = await supabase.from("community_members").insert({
    community_id: communityId,
    user_id: userId,
    role: "member",
  });
  if (error) throw normalizeError(error);
  await supabase
    .from("community_join_requests")
    .delete()
    .eq("community_id", communityId)
    .eq("user_id", userId);
}

export async function removeCommunityMember(communityId: string, userId: string) {
  const { error } = await supabase
    .from("community_members")
    .delete()
    .eq("community_id", communityId)
    .eq("user_id", userId);
  if (error) throw normalizeError(error);
  await supabase
    .from("community_join_requests")
    .delete()
    .eq("community_id", communityId)
    .eq("user_id", userId);
}

export async function setMemberRole(
  communityId: string,
  userId: string,
  role: "moderator" | "member",
) {
  const { error } = await supabase
    .from("community_members")
    .update({ role })
    .eq("community_id", communityId)
    .eq("user_id", userId);
  if (error) throw normalizeError(error);
}

export async function getSuggestedCommunities(meId: string, limit = 3): Promise<Community[]> {
  const { data, error } = await supabase
    .from("communities")
    .select<string, CommunityQueryRow>(COMMUNITY_SELECT)
    .eq("privacy", "public")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw normalizeError(error);
  return attachMemberships(
    ((data ?? []) as CommunityQueryRow[]).map((row) => mapCommunity(row)),
    meId,
  );
}
