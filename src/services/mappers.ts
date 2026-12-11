import type { CommunityVisibility } from "@/types/database";
import type { Community, Profile, ProfileSummary } from "@/types/models";

const LANGUAGE_KEY = "wadaag.language";

function storedLanguage(): "so" | "en" {
  if (typeof window === "undefined") return "en";
  const value = window.localStorage.getItem(LANGUAGE_KEY);
  return value === "so" ? "so" : "en";
}

/**
 * The live project stores profile images as `profile_picture` / `cover_photo`
 * and has no privacy/admin/language columns. These aliases keep the rest of
 * the UI on a stable model while the service layer is the only place that
 * knows the real column names.
 */
export const PROFILE_SUMMARY_SELECT =
  "id, username, full_name, avatar_url:profile_picture";

export const PROFILE_SELECT =
  "id, username, full_name, bio, location, website, created_at, updated_at, " +
  "avatar_url:profile_picture, cover_url:cover_photo";

export interface RawProfile {
  id: string;
  username: string;
  full_name: string;
  bio?: string | null;
  location?: string | null;
  website?: string | null;
  avatar_url?: string | null;
  cover_url?: string | null;
  profile_picture?: string | null;
  cover_photo?: string | null;
  created_at?: string;
  updated_at?: string;
}

export function mapProfileSummary(row: RawProfile): ProfileSummary {
  return {
    id: row.id,
    username: row.username,
    full_name: row.full_name,
    avatar_url: row.avatar_url ?? row.profile_picture ?? null,
    is_private: false,
  };
}

export function mapProfile(row: RawProfile): Profile {
  const createdAt = row.created_at ?? new Date(0).toISOString();
  return {
    ...mapProfileSummary(row),
    bio: row.bio ?? null,
    cover_url: row.cover_url ?? row.cover_photo ?? null,
    location: row.location ?? null,
    website: row.website ?? null,
    // Not present in the live schema yet. The UI keeps the fields so the
    // contract can be completed without another model refactor.
    is_private: false,
    is_admin: false,
    language: storedLanguage(),
    created_at: createdAt,
    updated_at: row.updated_at ?? createdAt,
  };
}

export function mapVisibility(privacy: string | null | undefined): CommunityVisibility {
  return privacy === "private" ? "private" : "public";
}

export interface RawCommunity {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  description?: string | null;
  privacy?: string | null;
  profile_picture?: string | null;
  cover_photo?: string | null;
  avatar_url?: string | null;
  cover_url?: string | null;
  created_at?: string;
}

export function mapCommunityBase(row: RawCommunity, memberCount = 0): Community {
  return {
    id: row.id,
    owner_id: row.owner_id,
    name: row.name,
    slug: row.slug,
    description: row.description ?? null,
    visibility: mapVisibility(row.privacy),
    avatar_url: row.avatar_url ?? row.profile_picture ?? null,
    cover_url: row.cover_url ?? row.cover_photo ?? null,
    created_at: row.created_at ?? new Date(0).toISOString(),
    member_count: memberCount,
    role: null,
    membership_status: null,
  };
}
