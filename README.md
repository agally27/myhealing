# myhealing

_Your personal healing journey._ A holistic wellbeing platform built with Next.js 16, Supabase and Tailwind CSS.

The plan and status for each phase are in [`docs/`](docs/).

## Quick start

Prerequisites: Node 22+ and Docker (for the local Supabase stack).

```bash
npm install
npm run db:start          # starts local Supabase, applies migrations + seed
cp .env.example .env.local
# fill .env.local with the URL / publishable / secret keys printed by db:start
npm run dev               # http://localhost:3000
```

Local auth emails (magic links, password resets) are caught by Mailpit at http://127.0.0.1:54324.

## Scripts

| Script                     | What it does                                                                                           |
| -------------------------- | ------------------------------------------------------------------------------------------------------ |
| `npm run check`            | Typecheck, lint, unit tests                                                                            |
| `npm test`                 | Unit tests (Vitest)                                                                                    |
| `npm run test:db`          | Row Level Security tests (pgTAP, needs local Supabase)                                                 |
| `npm run test:integration` | News and podcast ingest, end to end against local Supabase, using recorded fixtures                    |
| `npm run test:e2e`         | End-to-end tests (Playwright; run `npm run build` first)                                               |
| `npm run db:reset`         | Rebuild the local database from migrations + `seed.sql`                                                |
| `npm run db:types`         | Regenerate `src/types/database.ts` after changing migrations                                           |
| `npm run db:dev-publish`   | **Local only.** Publish the draft seed content so the app can be previewed (refuses non-local URLs)    |
| `npm run ai:embed`         | Embed published activities for companion retrieval (needs `VOYAGE_API_KEY`; `-- --dry-run` to preview) |

To use an already-installed Chromium for E2E instead of `npx playwright install`, set `PLAYWRIGHT_CHROMIUM_PATH`.

## Architecture

```
src/
  app/                 Routes & layouts only — thin
    (marketing)/       Public landing + legal pages
    (auth)/            Sign in / up / password reset
    (app)/             Signed-in shell: home, journey, explore, companion, profile
    auth/              Email link callbacks (PKCE code + token_hash)
    api/               Route handlers
  features/<name>/     Domain modules: schemas.ts (Zod), actions.ts (Server Actions),
                       server/ (server-only services), components/
  components/ui/       shadcn/ui primitives (owned, brand-tuned)
  components/shared/   Brand components (logo, empty states, form fields…)
  server/              server-only: Supabase clients, session DAL, audit log, env
  lib/                 Client-safe utilities (dates, routes, env)
  proxy.ts             Session refresh + coarse route protection
supabase/
  migrations/          Version-controlled SQL
  seed.sql             Local-only seed (draft content only)
  tests/database/      pgTAP RLS tests
tests/unit, tests/e2e, tests/integration
tests/fixtures/ingest   Recorded feed/API responses for ingest tests
```

Rules the code follows:

- **All private data is protected by RLS.** Services use the user-scoped Supabase client, and `src/server/db/admin.ts` (the secret key) is used only for account deletion and audit logging.
- **Authorisation happens next to the data.** Every Server Action and Route Handler re-verifies the session (`requireUser` / `requireMember`). `proxy.ts` is only a first gate.
- **Input is validated with Zod** before it reaches the database. "Today" is always computed on the server in the member's own timezone.
- **Cache Components is on.** Anything that reads the session sits inside `<Suspense>`, and `createSupabaseServerClient` calls `io()` so auth's clock reads never happen during prerendering.
- **Content honesty.** Seed content is inserted as `draft` and must be published by an editor. Features not yet built are labelled "Coming soon" and are never faked.
- **AI only sees what the member allows.** Every model call goes through `src/server/ai/` (server-only). Context is loaded per granted permission (`features/companion/server/context.ts`), private journal entries are never read, at most three relevant journal excerpts are shared, and each request is logged in `ai_requests` with the data categories it used and counted against a rolling 24-hour allowance. Without an API key, AI features say they're not switched on. They never fake replies.
- **Private files.** Journal photos live in the private `journal-media` bucket under `<user_id>/<entry_id>/`, are served only through short-lived signed URLs, and are deleted with their entry or account.
- **Studios make no false claims about sound.** Bells and soundscapes are generated in the browser (Web Audio) and named as what they are. Recorded audio lives in the private `studio-audio` bucket. Members can only open files that belong to a **published** `audio_tracks` row, through 3-hour signed URLs. Until recordings exist, the studios say so instead of showing placeholders.
- **Allergies are checked in layers, and fail closed.** Every recipe ingredient declares its UK allergens, and a recipe always includes them (database trigger). Diet labels can't contradict allergens (checks). A recipe can't be published until an editor marks its allergens reviewed. The app also scans ingredient names for allergen keywords (`features/nutrition/allergy.ts`). The database refuses to put a conflicting recipe in a member's meal plan, whatever the app sends. The AI meal planner only ever sees recipes that already passed these checks, never the member's allergies or diary.
- **Evidence is labelled, not implied.** Articles that make health claims, and every natural therapy, carry an evidence level (strong → insufficient) and can't be published without a named reviewer and at least one reference (database checks and triggers). News comes only from sources an editor has approved (`news_sources.enabled`), is shown as the source wrote it with a link, and lands as a draft unless that source is set to auto-publish. Research items always say what kind of study they are.
- **External calls are server-only.** Feeds, Europe PMC, Apple and Spotify are fetched in `src/server/integrations/` (https only, timeouts, size caps, no entity expansion). Podcast artwork is proxied through `next/image`; listening happens on Apple or Spotify, by link.
- **Practice counts automatically.** Studio sessions of a minute or more are saved to `practice_sessions`, and a database trigger adds the matching `activity_completions` row, so progress and streaks include them.
- **Challenges never punish.** Days can be done in any order, a run can be paused and carried on, and nothing resets. "Detox" means digital detox only. Nature and screen-free logs are private and count towards Progress through a database trigger.
- **The admin portal is checked twice.** `/admin` pages call `requireEditorPage` / `requireAdminPage` (others get "not found"), and every write goes through RLS or a security definer function that checks the role in the database. Delete is only possible for content that was never published; anything members may have used is archived. The member list shows no private data, and erasure needs the member's email typed exactly.

## Environment variables

See [`.env.example`](.env.example). Only `NEXT_PUBLIC_*` values reach the browser.

| Variable                                      | Where  | Notes                                                                                           |
| --------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`                        | all    | Used for auth email redirect links. Leave unset on Vercel previews (the branch URL is used)     |
| `NEXT_PUBLIC_SUPABASE_URL`                    | all    |                                                                                                 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`        | all    | Publishable (or legacy anon) key                                                                |
| `SUPABASE_SECRET_KEY`                         | server | **Secret.** Bypasses RLS. Never expose it.                                                      |
| `ANTHROPIC_API_KEY`                           | server | **Secret.** Enables the AI companion.                                                           |
| `AI_PROVIDER`                                 | server | `anthropic` (default) or `mock` (simulated replies for dev/tests; refused on Vercel production) |
| `AI_MODEL`                                    | server | Optional; defaults to `claude-opus-5-5`                                                         |
| `AI_DAILY_LIMIT`                              | server | Optional; AI requests per member per rolling 24 hours (default 30)                              |
| `VOYAGE_API_KEY`                              | server | Optional, **secret**. Embeddings for grounding answers in published content                     |
| `CRON_SECRET`                                 | server | **Secret**, 16+ characters. Vercel Cron sends it to `/api/cron/ingest` (daily news + podcasts)  |
| `SPOTIFY_CLIENT_ID` / `SPOTIFY_CLIENT_SECRET` | server | Optional, **secret**. Adds Spotify to the editors' podcast finder; Apple works without keys     |

## Deploying (Supabase + Vercel)

The full step-by-step runbook, including every environment variable and the `/api/health` readiness check, is in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md). In short:

1. **Supabase:** create projects for preview/dev and production (London `eu-west-2` region recommended for UK GDPR). Then:
   - Apply the migrations with the **Database migrations** GitHub Action (Actions → Run workflow), after adding the Supabase secrets it lists. From a terminal, use `npx supabase db push --remote=<ref>` (CLI v3 targets the local database without `--remote`).
   - In Auth settings, enable email confirmation and set a minimum password length of 10 with letters and digits, matching `config.jsonc`.
   - Set the Site URL and redirect URLs to `https://<domain>/auth/callback`.
   - Configure custom SMTP (for example Resend) before real users arrive.
2. **Vercel:** import the repo and set the variables above per environment (the AI ones are optional). Preview deployments should point at the dev Supabase project, and production at the production project.
3. **Migrations:** add new SQL files under `supabase/migrations/`, test them with `npm run db:reset && npm run test:db`, then apply them to each environment (the Database migrations Action) before deploying code that depends on them.
4. **Content:** editors add, review and publish everything in the admin portal at `/admin` (activities, affirmations, challenges, recipes, library articles, natural therapies, studio audio and news sources). The database enforces the publishing rules: allergens reviewed for recipes, a reviewer and references for articles and therapies, and a prompt for every day of a challenge. Audio is uploaded from the browser straight to the private `studio-audio` bucket. Seed content exists locally only, as drafts.
5. **News:** approve sources under Admin → Content → News sources (`enabled`, and `auto_publish` only if items may go live without review), then review drafts under Admin → News review.
6. **Podcasts:** an editor curates shows at `/explore/podcasts/manage`. Publishing a show fetches its latest episodes; the daily cron keeps them fresh.
7. **Roles:** grant the first administrator once with SQL:
   `insert into public.user_roles (user_id, role) values ('<uuid>', 'admin');`
   After that, admins grant and remove editor and admin roles under Admin → Members (through a database function that re-checks the caller is an admin).

## Disclaimer

myhealing supports everyday wellbeing. It is not a medical device and does not provide diagnosis or treatment.
