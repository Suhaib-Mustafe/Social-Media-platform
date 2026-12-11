# WADAAG

WADAAG (“share” in Somali) is a bilingual Somali social networking and community
platform. This repository contains the React + TypeScript frontend, built against
an existing Supabase project. It does not create or modify any backend objects.

- **Languages:** Somali (`so`) and English (`en`)
- **Stack:** React 19, Vite, TypeScript, React Router, Tailwind CSS 4,
  Supabase JS, React Hook Form, Zod, Lucide React
- **Backend:** Supabase Auth, Postgres (PostgREST) and Storage

> **Integration status:** the frontend compiles and builds, and the service
> layer has been reconciled with the columns that could be verified through the
> live project’s public API. Authenticated flows (posting, comments, follows,
> notifications, moderation, uploads) could **not** be end-to-end tested because
> no test account or schema dump was available. See
> [`docs/BACKEND_CONTRACT.md`](docs/BACKEND_CONTRACT.md) for the exact verified
> schema, assumptions and missing dependencies.

## Getting started

```bash
npm install
cp .env.example .env      # Windows: copy .env.example .env
```

Fill `.env` with the project URL and the **publishable/anon** key:

```dotenv
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<publishable-or-anon-key>
```

Then run:

```bash
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Type-check and create a production build |
| `npm run typecheck` | Run `tsc --noEmit` |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run `oxlint` over `src` |

## Environment safety

- Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are read.
- Vite inlines `VITE_*` variables into the client bundle, so **never** put a
  `service_role` key there. `src/lib/supabase/client.ts` refuses to start if the
  key looks like a service-role key.
- If the two variables are missing, the app renders a configuration screen
  instead of failing silently.
- `.env` is ignored by git; `.env.example` contains placeholders only.

## Architecture

```text
src/
├── app/                 # Providers, error boundary, router, App
├── components/
│   ├── layout/          # AppShell, TopBar, Sidebar, RightRail, MobileNav
│   ├── shared/          # PostCard, CommentCard, UserCard, media, time
│   └── ui/              # Buttons, inputs, modal, tabs, toast, states
├── features/
│   ├── auth/            # AuthProvider, auth pages, profile setup
│   ├── communities/     # Join/leave, create/edit, member management
│   ├── moderation/      # Report modal
│   ├── posts/           # Composer, create-post flow
│   └── relationships/   # Follow button
├── hooks/               # Async data, infinite scroll, notifications polling
├── i18n/                # Somali/English dictionaries and provider
├── lib/                 # Supabase client, errors, validation, formatting
├── pages/               # Route-level screens
├── routes/              # Protected/guest route guards
├── services/            # All Supabase reads/writes, mapping, storage
└── types/               # Database contract and UI models
```

Conventions:

- Feature-based folders; reusable primitives live in `components/ui`.
- All backend access goes through `src/services/`. Pages never call
  `supabase.from(...)` directly.
- The live column names are translated to stable UI models in
  `src/services/mappers.ts`, so the rest of the UI does not depend on schema
  naming.
- Every user-facing string goes through `src/i18n/translations.ts`. Adding a key
  requires adding both `so` and `en` entries.
- Every page handles loading, empty and error states.
- No fake users, posts, counts or engagement are seeded anywhere.

## Routes

| Path | Access | Purpose |
| --- | --- | --- |
| `/login` | guest | Email/password and Google sign-in |
| `/signup` | guest | Create an account |
| `/forgot-password` | guest | Request a reset email |
| `/reset-password` | public | Set a new password from the email link |
| `/verify-email` | public | Email confirmation instructions |
| `/auth/callback` | public | OAuth callback |
| `/guidelines` | public | Community guidelines |
| `/welcome` | authenticated | Profile setup (username/full name) |
| `/` | protected | Home feed (latest/popular) |
| `/explore` | protected | Discover posts, people, communities |
| `/search` | protected | Search people, posts, communities, hashtags |
| `/post/:postId` | protected | Post detail with comments |
| `/u/:username` | protected | Public profile and posts |
| `/communities` | protected | Community directory |
| `/c/:slug` | protected | Community feed and members |
| `/notifications` | protected | Notification list |
| `/saved` | protected | Bookmarked posts |
| `/settings` | protected | Account, privacy, language, security, data |
| `/admin/reports` | protected | Moderation queue (admin only) |
| `*` | public | Not found |

## Internationalisation

- `I18nProvider` stores the chosen language in `localStorage` and updates
  `<html lang>`.
- Somali is the default for browsers that report `so`; otherwise English.
- The language switch is in Settings and in the top bar/profile menu.
- Dates and relative times are localised with `Intl` using `so-SO` / `en-GB`.

## Verified backend limitations

These are facts confirmed against the live project’s public API, not guesses.
Each one is documented in `docs/BACKEND_CONTRACT.md`.

- `profiles` uses `profile_picture` / `cover_photo`, not `avatar_url` /
  `cover_url`. There are no `is_private`, `is_admin` or `language` columns, so
  private accounts, the admin flag and server-side language sync are inactive
  until those columns exist. The UI defaults them safely.
- `posts` uses `user_id`, not `author_id`.
- `comments` uses `user_id` and `parent_comment_id`, not `author_id` /
  `parent_id`.
- `hashtags` uses `name` and a denormalised `count`, not `tag` / `created_at`.
- `communities` uses `privacy`, `profile_picture` and `cover_photo`, not
  `visibility`, `avatar_url` / `cover_url`.
- `post_media` only exposes `id` and `post_id` publicly; no URL/type/position
  columns were found. Media posts are therefore unsupported.
- No Storage buckets (`avatars`, `covers`, `post-media`, `community-media`)
  exist. Uploads fail with an explicit “storage unavailable” error.
- `follows` has no `status` column. Follows are immediate; follow requests
  cannot be represented with the current schema.
- `account_requests` does not exist. `account_deletion_requests` does, so only
  deletion requests are accepted; export and deactivation fail explicitly.
- Unread notifications use a 30-second poll plus local events; Realtime is not
  assumed.
- The “Popular” feed ranks the current page client-side. Global ranking needs a
  metrics view/RPC.
- Notification fan-out, global ranking, account-request processing and media
  cleanup require server-side triggers/jobs that do not exist yet.

## Testing status

- `npm run typecheck` — passes.
- `npm run build` — passes (Vite warns about a large single chunk).
- Public/unauthenticated screens and guards — implemented.
- Authenticated backend flows — **not verified end-to-end**; a test account and a
  schema dump are required before claiming they work.

## Legacy demo

The previous frontend-only demo is preserved under `legacy-src/` for reference
and is not part of the application build.
