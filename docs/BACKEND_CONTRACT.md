# WADAAG — Backend Contract

This document describes the **typed contract** the WADAAG frontend expects from
its Supabase project, and records what has actually been verified against the
live project.

> **Status: partially verified.** Auth settings and a subset of public columns
> were confirmed through the project’s anon REST API. Tables protected by RLS
> could not be inspected, and no test account or schema dump was available, so
> authenticated flows are still unverified. Nothing here creates or changes the
> backend.

## Verified against the live project

Verified on the project referenced by `.env` using the publishable/anon key.
Queries that RLS denied are marked “not inspectable”.

### Auth settings

| Setting | Value |
| --- | --- |
| Email signup | enabled |
| Email confirmation | required (`mailer_autoconfirm: false`) |
| Anonymous users | disabled |
| Google OAuth | not verified |

### Tables with confirmed columns

| Table | Confirmed columns |
| --- | --- |
| `profiles` | `id`, `username`, `full_name`, `profile_picture`, `cover_photo`, `bio`, `location`, `website`, `deleted_at`, `created_at`, `updated_at` |
| `posts` | `id`, `user_id`, `community_id`, `content`, `visibility`, `comments_enabled`, `status`, `deleted_at`, `created_at`, `updated_at` |
| `comments` | `id`, `post_id`, `user_id`, `parent_comment_id`, `content`, `deleted_at`, `created_at`, `updated_at` |
| `hashtags` | `id`, `name`, `count` |
| `post_hashtags` | `post_id`, `hashtag_id` |
| `communities` | `id`, `owner_id`, `name`, `slug`, `description`, `privacy`, `profile_picture`, `cover_photo`, `status`, `deleted_at`, `created_at`, `updated_at` |
| `post_media` | `id`, `post_id` only — no URL, type or position columns were found |

### Verified foreign-key hints

`posts_user_id_fkey`, `posts_community_id_fkey`,
`communities_owner_id_fkey`, `comments_user_id_fkey`,
`follows_follower_id_fkey`, `follows_following_id_fkey`,
`post_media_post_id_fkey`, `post_hashtags_post_id_fkey`,
`post_hashtags_hashtag_id_fkey`.

### Tables that exist but are not inspectable

Anon `SELECT` is denied (`42501`) for these, so their exact columns are unknown:

`follows`, `blocks`, `post_likes`, `comment_likes`, `bookmarks`,
`community_members`, `community_join_requests`, `notifications`,
`notification_preferences`, `reports`, `user_settings`, `follow_requests`,
`account_deletion_requests`.

### Confirmed gaps vs. the target contract

| Target assumption | Live reality | Frontend handling |
| --- | --- | --- |
| `profiles.avatar_url` / `cover_url` | `profile_picture` / `cover_photo` | Aliased in `mappers.ts` |
| `profiles.is_private` | missing | Defaults to `false`; privacy toggle is inert |
| `profiles.is_admin` | missing | Defaults to `false`; admin screen hidden |
| `profiles.language` | missing | Language stored in `localStorage` only |
| `posts.author_id` | `user_id` | Mapped in the posts service |
| `comments.author_id` / `parent_id` | `user_id` / `parent_comment_id` | Mapped in the comments service |
| `hashtags.tag` / `created_at` | `name` / `count` | Search/trending use `name` and `count` |
| `communities.visibility` / `avatar_url` / `cover_url` | `privacy` / `profile_picture` / `cover_photo` | Mapped in the communities service |
| `post_media.url` / `media_type` / `position` | missing | Media posts are refused explicitly |
| `follows.status` | absent | Follows are immediate; requests are unsupported |
| `account_requests` | missing; `account_deletion_requests` exists | Only deletion requests are accepted |
| Storage buckets | none exist | Uploads fail with “storage unavailable” |
| `hashtags?select=...,post_hashtags(count)` | `42803` aggregate error | Services select `id, name, count` instead |

### What this means

- The UI renders and compiles, but **do not claim authenticated flows are
  tested**. They need a test account and a schema dump.
- Private accounts, follow requests, media, admin moderation, data export and
  account deactivation are blocked by missing schema/columns.
- To fully activate the product, add the missing columns/tables and buckets from
  the target contract below (or adapt the contract), then regenerate types and
  re-test every service.

---

## How to verify / regenerate

1. Put the project URL and **anon/publishable** key in `.env` (see `.env.example`).
2. Dump the real schema:

   ```bash
   npx supabase db dump --schema public > schema.sql
   ```

3. Regenerate the authoritative TypeScript types and replace
   `src/types/database.ts`:

   ```bash
   npx supabase gen types typescript --project-id <project-ref> > src/types/database.ts
   ```

4. Compare the generated types to this document, then run
   `npm run typecheck` and fix every mismatch in `src/services/`.

Never put a `service_role` key in a `VITE_*` variable. The client refuses to
start if the anon key contains `service_role` (`src/lib/supabase/client.ts`).

---

## Enums

| Enum | Values |
| --- | --- |
| `language_code` | `so`, `en` |
| `post_visibility` | `public`, `followers`, `community` |
| `media_type` | `image`, `video` |
| `follow_status` | `pending`, `accepted` |
| `community_visibility` | `public`, `private` |
| `community_role` | `owner`, `moderator`, `member` |
| `membership_status` | `active`, `pending` |
| `report_status` | `pending`, `reviewing`, `resolved`, `dismissed` |
| `notification_type` | `follow`, `follow_request`, `follow_accepted`, `post_like`, `comment`, `reply`, `mention`, `community_join`, `community_request`, `community_approved`, `community_rejected` |

If these enums are plain `text` columns with `CHECK` constraints in the real
database, keep the same value strings.

---

## Tables and columns

> **The sections below are the target contract, not the live schema.** Where
> they differ from the verified section above, the live project wins until the
> missing columns/tables are added. The service layer already aliases the
> confirmed differences (see `src/services/mappers.ts` and each service).

### `profiles`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | Must equal `auth.users.id` |
| `username` | `text` unique, not null | Lowercase handle without `@` |
| `full_name` | `text` not null | |
| `bio` | `text` null | Max 160 in UI |
| `avatar_url` | `text` null | Public URL in `avatars` |
| `cover_url` | `text` null | Public URL in `covers` |
| `location` | `text` null | |
| `website` | `text` null | |
| `is_private` | `boolean` not null default `false` | |
| `is_admin` | `boolean` not null default `false` | **Must only be writable by a trusted server/admin path, never by the user.** |
| `language` | `language_code` not null default `so` | |
| `created_at` | `timestamptz` not null default `now()` | |
| `updated_at` | `timestamptz` not null default `now()` | |

### `follows`

| Column | Type | Notes |
| --- | --- | --- |
| `follower_id` | `uuid` FK → `profiles.id` | |
| `following_id` | `uuid` FK → `profiles.id` | |
| `status` | `follow_status` not null default `pending` | `accepted` immediately for public accounts |
| `created_at` | `timestamptz` | |
| — | PK / unique `(follower_id, following_id)` | Required to prevent duplicate follows |

FK names used by embedded selects:
`follows_follower_id_fkey`, `follows_following_id_fkey`.

### `blocks`

| Column | Type | Notes |
| --- | --- | --- |
| `blocker_id` | `uuid` FK → `profiles.id` | |
| `blocked_id` | `uuid` FK → `profiles.id` | |
| `created_at` | `timestamptz` | |
| — | PK / unique `(blocker_id, blocked_id)` | |

FK name used: `blocks_blocked_id_fkey`.

### `posts`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | |
| `author_id` | `uuid` FK → `profiles.id` | |
| `community_id` | `uuid` null FK → `communities.id` | |
| `content` | `text` not null | Max 2000 in UI |
| `visibility` | `post_visibility` not null default `public` | |
| `comments_enabled` | `boolean` not null default `true` | |
| `created_at` | `timestamptz` | Cursor for pagination |
| `updated_at` | `timestamptz` | |

FK names used: `posts_author_id_fkey`, `posts_community_id_fkey`.

### `post_media`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | |
| `post_id` | `uuid` FK → `posts.id` on delete cascade | |
| `uploader_id` | `uuid` FK → `profiles.id` | |
| `url` | `text` not null | Public URL in `post-media` |
| `media_type` | `media_type` not null | |
| `position` | `int` not null default `0` | Display order |
| `created_at` | `timestamptz` | |

### `post_likes`

| Column | Type | Notes |
| --- | --- | --- |
| `post_id` | `uuid` FK → `posts.id` on delete cascade | |
| `user_id` | `uuid` FK → `profiles.id` | |
| `created_at` | `timestamptz` | |
| — | PK / unique `(post_id, user_id)` | |

### `comments`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | |
| `post_id` | `uuid` FK → `posts.id` on delete cascade | |
| `author_id` | `uuid` FK → `profiles.id` | |
| `parent_id` | `uuid` null FK → `comments.id` on delete cascade | One reply level |
| `content` | `text` not null | Max 1000 in UI |
| `created_at` | `timestamptz` | Cursor for pagination |
| `updated_at` | `timestamptz` | |

FK name used: `comments_author_id_fkey`.

### `comment_likes`

| Column | Type | Notes |
| --- | --- | --- |
| `comment_id` | `uuid` FK → `comments.id` on delete cascade | |
| `user_id` | `uuid` FK → `profiles.id` | |
| `created_at` | `timestamptz` | |
| — | PK / unique `(comment_id, user_id)` | |

### `bookmarks`

| Column | Type | Notes |
| --- | --- | --- |
| `post_id` | `uuid` FK → `posts.id` on delete cascade | |
| `user_id` | `uuid` FK → `profiles.id` | |
| `created_at` | `timestamptz` | |
| — | PK / unique `(post_id, user_id)` | |

### `hashtags`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | |
| `tag` | `text` unique, not null | Lowercase, no `#` |
| `created_at` | `timestamptz` | |

The UI writes new tags on post creation, so authenticated users need
`insert`/`select` access (or a `SECURITY DEFINER` helper).

### `post_hashtags`

| Column | Type | Notes |
| --- | --- | --- |
| `post_id` | `uuid` FK → `posts.id` on delete cascade | |
| `hashtag_id` | `uuid` FK → `hashtags.id` on delete cascade | |
| — | PK / unique `(post_id, hashtag_id)` | |

### `communities`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | |
| `owner_id` | `uuid` FK → `profiles.id` | |
| `name` | `text` not null | |
| `slug` | `text` unique, not null | URL-safe |
| `description` | `text` null | |
| `visibility` | `community_visibility` not null default `public` | |
| `avatar_url` | `text` null | Public URL in `community-media` |
| `cover_url` | `text` null | Public URL in `community-media` |
| `created_at` | `timestamptz` | |
| `updated_at` | `timestamptz` | |

### `community_members`

| Column | Type | Notes |
| --- | --- | --- |
| `community_id` | `uuid` FK → `communities.id` on delete cascade | |
| `user_id` | `uuid` FK → `profiles.id` | |
| `role` | `community_role` not null default `member` | |
| `status` | `membership_status` not null default `active` | `pending` for private-community requests |
| `joined_at` | `timestamptz` | |
| — | PK / unique `(community_id, user_id)` | |

FK name used: `community_members_user_id_fkey`.

The frontend counts members with `members:community_members(count)`. RLS on
`community_members` must allow counting active members for visible communities.

### `notifications`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | |
| `user_id` | `uuid` FK → `profiles.id` | Recipient |
| `actor_id` | `uuid` null FK → `profiles.id` | Person who triggered it |
| `type` | `notification_type` not null | |
| `entity_type` | `text` null | e.g. `post`, `comment`, `community`, `profile` |
| `entity_id` | `uuid` null | Target entity |
| `read` | `boolean` not null default `false` | |
| `created_at` | `timestamptz` | |

FK name used: `notifications_actor_id_fkey`.

### `notification_preferences`

| Column | Type | Notes |
| --- | --- | --- |
| `user_id` | `uuid` PK FK → `profiles.id` | |
| `follows` | `boolean` not null default `true` | |
| `likes` | `boolean` not null default `true` | |
| `comments` | `boolean` not null default `true` | |
| `mentions` | `boolean` not null default `true` | |
| `communities` | `boolean` not null default `true` | |
| `follow_requests` | `boolean` not null default `true` | |

### `reports`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | |
| `reporter_id` | `uuid` FK → `profiles.id` | |
| `target_type` | `text` not null | `user`, `post`, `comment`, `community` |
| `target_id` | `uuid` not null | |
| `reason` | `text` not null | See reason keys below |
| `details` | `text` null | |
| `status` | `report_status` not null default `pending` | |
| `reviewer_id` | `uuid` null FK → `profiles.id` | |
| `created_at` | `timestamptz` | |
| `reviewed_at` | `timestamptz` null | |

FK name used: `reports_reporter_id_fkey`.

Reason values written by the UI: `spam`, `harassment`, `hate_speech`,
`violence`, `nudity`, `misinformation`, `impersonation`, `other`.

### `account_requests` — **does not exist in the live project**

The live project instead has `account_deletion_requests` (columns not
inspectable). The frontend only supports deletion requests for now; export and
deactivation show an explicit unsupported-backend error.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | |
| `user_id` | `uuid` FK → `profiles.id` | |
| `type` | `text` not null | `export`, `deactivate`, `delete` |
| `status` | `text` not null default `pending` | `pending`, `processed`, `rejected` |
| `created_at` | `timestamptz` | |
| `processed_at` | `timestamptz` null | |

---

## Storage buckets — **none exist in the live project**

All four buckets below return “Bucket not found”. The client maps this to a
`schema_mismatch` / “storage unavailable” error instead of pretending an upload
worked. Create the buckets and policies before enabling media.

| Bucket | Public read | Write path convention | Used for |
| --- | --- | --- | --- |
| `avatars` | yes | `<user-id>/<timestamp>-<uuid>.<ext>` | Profile pictures (≤ 5 MB) |
| `covers` | yes | `<user-id>/<timestamp>-<uuid>.<ext>` | Cover images (≤ 5 MB) |
| `post-media` | yes | `<user-id>/<timestamp>-<uuid>.<ext>` | Post images/videos (≤ 25 MB) |
| `community-media` | yes | `<user-id>/<timestamp>-<uuid>.<ext>` | Community avatar/cover (≤ 5 MB) |

Required storage policies:

- `select` for `anon`/`authenticated` on all four buckets (public rendering).
- `insert`, `update`, `delete` for `authenticated` only when the first path
  segment equals `auth.uid()`.

Allowed MIME types enforced client-side: `image/jpeg`, `image/png`,
`image/webp`, `image/gif`, `video/mp4`, `video/webm`. Mirror these as bucket
`allowed_mime_types` / `file_size_limit` where possible.

The frontend gets public URLs with `getPublicUrl`, so buckets must be public.
If they are private, every media URL must be replaced with signed URLs and the
service layer updated.

---

## Row Level Security assumptions

The client never bypasses RLS. These policies are required for the UI to work
as designed; they are assumptions, not verified facts.

### `profiles`
- `select`: public profiles to everyone; private profiles to self, accepted
  followers and admins (the UI also hides content client-side, but RLS must be
  the real gate).
- `insert`: `auth.uid() = id` (profile setup).
- `update`: `auth.uid() = id`, but **not** `is_admin` (protect with a trigger or
  column-level privilege).
- `delete`: not from the client.

### `follows`
- `select`: rows where the user is follower or following; accepted follow rows
  may be public to support counts.
- `insert`: `follower_id = auth.uid()`.
- `update`: the followed user accepts/declines requests (`following_id = auth.uid()`).
- `delete`: follower or followed user.

### `blocks`
- `select`/`insert`/`delete`: `blocker_id = auth.uid()`.
- Blocked users must be excluded from feed/search/profile queries by policy or
  by the service layer — the UI filters what it fetches, but server enforcement
  is required.

### `posts`
- `select`: public posts; `followers` posts to accepted followers; `community`
  posts to active community members; own posts always; admins for moderation.
- `insert`: `author_id = auth.uid()`.
- `update`/`delete`: author only (or admin delete, if intended).

### `post_media`, `post_likes`, `comments`, `comment_likes`, `bookmarks`
- `select`: follow the visibility of the parent post.
- `insert`: `user_id`/`author_id`/`uploader_id` = `auth.uid()` and the parent is
  visible/writable by the caller.
- `delete`: owner of the row, post author, or admin as appropriate.

### `hashtags`, `post_hashtags`
- `select`: everyone.
- `insert`: authenticated; link insert only for own posts.

### `communities`
- `select`: public communities to everyone; private communities to active
  members, pending requesters and admins.
- `insert`: `owner_id = auth.uid()`.
- `update`/`delete`: owner (and moderators for update, if intended).

### `community_members`
- `select`: active members of visible communities + own row + moderators/owner.
- `insert`: `user_id = auth.uid()` (join/request) or owner/moderator adding users.
- `update`/`delete`: owner and moderators only, and never let a user promote
  themselves. The UI restricts role controls to owner/moderator, but the policy
  must enforce it.

### `notifications`, `notification_preferences`
- All operations: `user_id = auth.uid()`.

### `reports`
- `insert`: `reporter_id = auth.uid()`.
- `select`/`update`: admins only (`profiles.is_admin = true`). Users should not
  be able to read the moderation queue.

### `account_requests`
- `insert`/`select`: `user_id = auth.uid()`.
- `update`: server/admin only.

---

## Database functions, triggers and views still required

The frontend does **not** call any RPC today. Everything below must exist in the
database for the product to behave as described; none of it can be built from
the browser safely.

1. **Notification fan-out.** Follows, follow requests/acceptance, likes,
   comments, replies, mentions and community join/approval must create rows in
   `notifications` from `SECURITY DEFINER` triggers. The frontend only reads,
   marks read and deletes notifications. Without triggers the notifications
   page will stay empty.
2. **`popular` global ranking.** The feed sorts the current page client-side by
   `like_count * 2 + comment_count * 3`; this is not a global ranking. To rank
   across the whole table, add a view/RPC such as `post_metrics`
   (`post_id`, `like_count`, `comment_count`, `score`, `created_at`) and switch
   `getHomeFeed`/`getCommunityFeed` to it. Documented limitation in the UI.
3. **Account export / deactivate / delete.** The live project has no
   `account_requests` table; only `account_deletion_requests` is present, so the
   UI accepts deletion requests only. A trusted server job must process
   `delete` (remove auth user + cascade data) and any future export/deactivate
   queue. The frontend must never be given service-role credentials to do this.
4. **`profiles.is_admin` assignment.** Must be set by an operator or admin, not
   by the account owner. The admin screen only renders when the column is true.
5. **Counts.** `post_likes(count)`, `comments(count)` and
   `community_members(count)` rely on PostgREST aggregate selects. If the
   project disables aggregates, add counter columns maintained by triggers or
   dedicated count views.
6. **Username uniqueness and case folding.** Enforce a unique lower-case index on
   `profiles.username`; the UI lowercases before saving.
7. **`updated_at` maintenance.** Add a shared `set_updated_at` trigger to every
   table with that column.
8. **Media cleanup.** Deleting a post/community/profile image should also remove
   orphaned storage objects. The client deletes rows only; a storage trigger or
   scheduled job is required.

---

## Realtime and polling

Realtime is **not** assumed. Unread notification badges and lists refresh by:

- a 30-second poll of unread notifications (`useUnreadNotifications`), and
- local browser events (`wadaag:notifications-changed`) fired after mutations.

If Realtime is added later, replace the poll without changing page contracts.

---

## Error contract

`normalizeError` maps PostgREST/Auth/Storage failures to stable codes used by
the translation dictionaries (`error.*`). Unknown failures fall back to
`error.unknown`. Error codes currently handled include validation, duplicate,
unauthorized, forbidden, not_found, invalid_credentials, rate_limit, network,
storage, and unknown. Keep database error messages in English so they can be
matched, and prefer PostgREST error codes over message text.
