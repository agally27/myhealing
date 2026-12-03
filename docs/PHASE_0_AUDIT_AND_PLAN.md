# myhealing — Phase 0: Repository Audit & Implementation Plan

_Audit date: 2026-12-03 · Branch: `claude/myhealing-platform-spec-d5aslx`_

## 1. Audit findings

### 1.1 `agally27/myhealing` (this repository)

| Area                  | Finding                                               |
| --------------------- | ----------------------------------------------------- |
| Framework             | None. The repository has **no commits and no files**. |
| Dependencies          | None.                                                 |
| Application structure | None.                                                 |
| Design system         | None.                                                 |
| Database / Supabase   | No project config, migrations or types.               |
| Authentication        | None.                                                 |
| Integrations          | None.                                                 |
| Deployment            | No Vercel config, no CI.                              |

**Conclusion:** this is a greenfield build. Nothing exists that could be overwritten or broken, so Phase 1 starts by scaffolding.

### 1.2 Design reference: `agally27/healing-outside-the-box`

It's a single static `index.html` (about 53 KB, no build step). It's a personal landing page for a parent educator, not an app, so it has no components, data model or auth to reuse. What carries over is the **design philosophy**:

| Element      | Reference                                                                                                                     | Carried into myhealing                                                                                                  |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Display type | Young Serif                                                                                                                   | Kept: warm serif headings.                                                                                              |
| Body type    | Nunito Sans                                                                                                                   | Kept: rounded, friendly sans.                                                                                           |
| Accent type  | Caveat (handwritten)                                                                                                          | Used sparingly, e.g. for affirmation cards and journal prompts only.                                                    |
| Palette      | Lavender, sage and blush on violet-tinted paper                                                                               | **Replaced** by the myhealing palette in the spec (forest, sage, eucalyptus, ivory, cream, sand, terracotta, charcoal). |
| Tokens       | CSS custom properties: `--paper`, `--paper-raised`, `--ink`, `--ink-soft`, `--line`, `--radius: 18px`, two-level soft shadows | Same token _shape_, expressed as Tailwind v4 `@theme` variables plus shadcn semantic tokens.                            |
| Theming      | Light and dark, following the system preference                                                                               | Light, dark and system, with a user toggle.                                                                             |
| Mobile       | Native-style bottom tab bar                                                                                                   | Bottom navigation on mobile, sidebar on desktop.                                                                        |
| Motion       | Hand-drawn SVG vine, drifting-seed canvas                                                                                     | Subtle organic motion, respecting `prefers-reduced-motion`.                                                             |
| Tone         | Lived-experience disclaimer kept prominent                                                                                    | Non-clinical disclaimers in AI, insights and natural-therapies screens.                                                 |

The reference has **no photography** (an illustration placeholder only). `agally27/healing-outside-the-box-app` also exists, but this session wasn't permitted to attach it. If it contains a newer design, please grant access or share screenshots.

### 1.3 Toolchain available in the build environment

- Node 22 with npm and pnpm.
- Docker and PostgreSQL 16, which are enough to run the Supabase CLI locally and to run real RLS and permission tests against Postgres.
- Current stable versions: Next 16.5, React 19.3, Tailwind 4.3, `@supabase/ssr` 0.12, `@supabase/supabase-js` 2.120, Zod 4.6, Vitest 5.1, Playwright 1.65, `@anthropic-ai/sdk` 1.16.

## 2. Target architecture

```
myhealing/
├─ src/
│  ├─ app/                         # Routes & layouts only (thin)
│  │  ├─ (marketing)/              # Public landing, legal
│  │  ├─ (auth)/                   # sign-in, sign-up, callback, reset
│  │  ├─ (app)/                    # Authenticated shell (nav, theme)
│  │  │  ├─ home/  journey/  explore/  companion/  profile/
│  │  ├─ admin/                    # Role-gated portal (server-checked)
│  │  └─ api/                      # Route handlers (validated with Zod)
│  ├─ features/                    # One folder per domain module
│  │  └─ <feature>/{components,server,schemas,hooks,types.ts}
│  ├─ components/
│  │  ├─ ui/                       # shadcn/ui primitives (owned code)
│  │  └─ shared/                   # Brand components: cards, nav, empty states
│  ├─ server/                      # server-only: services, repositories
│  │  ├─ db/                       # Supabase clients (server, admin), queries
│  │  ├─ ai/                       # Gateway, providers, prompts/, context, usage
│  │  └─ integrations/             # podcasts, news, tts, stt, nutrition, media
│  ├─ lib/                         # Pure utilities (client-safe)
│  ├─ hooks/
│  └─ types/database.ts            # Generated by `supabase gen types`
├─ supabase/
│  ├─ migrations/                  # Version-controlled SQL
│  ├─ seed.sql                     # Reference data only (categories, breathing patterns)
│  └─ tests/                       # pgTAP RLS tests
├─ tests/{unit,api,e2e}/
└─ .env.example
```

**Key rules**

- Every file under `src/server/**` begins with `import "server-only"`. The service-role client exists only in `server/db/admin.ts`.
- Reads use the user-scoped Supabase client, so RLS applies. Privileged writes such as admin tasks, account deletion and AI usage accounting go through explicit server services.
- All API input and output, and all AI structured output, are validated with Zod schemas that live in `features/<x>/schemas`.
- Business logic lives once in `features/<x>/server`. Routes and server actions only call into it.

### 2.1 Data model (initial outline)

Every table gets UUID primary keys, `created_at` and `updated_at` triggers, foreign keys with deliberate `ON DELETE` behaviour, and RLS enabled.

- **Identity:** `profiles` (1:1 `auth.users`), `user_roles` (`admin`, `editor`), `user_preferences`, `ai_permissions` (per-scope consent: journal, mood, sleep, goals, activity), `notification_settings`.
- **Tracking:** `daily_checkins` (mood, energy, stress, sleep quality), `sleep_records`, `hydration_records`, `wellness_goals`, `journal_entries`, `journal_tags`, `journal_entry_tags`, `journal_media`.
- **Journey:** `activities` (catalogue), `journey_days`, `journey_items` (status: planned, completed, skipped, rescheduled), `activity_completions`, `programmes`, `programme_days`, `challenges`, `challenge_enrolments`, `challenge_progress`.
- **Content:** `content_categories`, `articles`, `article_references`, `recipes`, `recipe_ingredients`, `yoga_sessions`, `meditation_sessions`, `breathing_patterns`, `audio_tracks`, `natural_therapies`, `affirmations`, `podcasts`, `podcast_episodes`, `news_items`, `learning_paths`. All content shares a `status` enum (draft, published, archived), `published_at`, `author_id` and `featured`.
- **Engagement:** `favourites` (polymorphic: `content_type` + `content_id`), `recently_viewed`, `user_affirmations`, `meal_plans`, `food_diary_entries`, `shopping_lists`.
- **AI:** `ai_conversations`, `ai_messages`, `ai_usage` (tokens and cost per request), `ai_prompt_versions`.
- **Platform:** `notifications`, `subscriptions`, `audit_log`, `data_export_requests`.

**RLS pattern:** private tables use `user_id = auth.uid()`. Content tables allow `SELECT` when `status = 'published'` for everyone signed in, and full access through an `is_admin()` / `is_editor()` security-definer helper.

**Storage buckets:**

- `avatars` (private per user).
- `journal-media` (private per user; path prefix `user_id/`).
- `content-media` (public read, admin write).

### 2.2 AI gateway

`server/ai/` contains:

- `provider.ts`: an interface with an Anthropic implementation, selected by `AI_PROVIDER`.
- `prompts/<name>.v<n>.ts`: versioned, typed prompts.
- `context.ts`: retrieves only consented, relevant slices, such as the last 14 days of check-ins or the top-k journal entries by embedding similarity.
- `usage.ts`: token logging.
- `rate-limit.ts`: a per-user Postgres-backed limiter, so there's no extra infrastructure.
- `structured.ts`: Zod-validated JSON output for programmes and meal plans.
- `safety.ts`: non-diagnostic framing, crisis-language detection that shows UK helplines (Samaritans 116 123, NHS 111), and an allergy filter applied **after** generation.

RAG over the library uses `pgvector` in Supabase. It's introduced in Phase 3, not before.

## 3. Phase plan

| Phase                     | Scope                                                                                                                                                                                                                                                                                             | Exit criteria                                                                                     |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| **1. Core**               | Next.js scaffold, design tokens, theme, shadcn primitives, app shell (bottom nav and sidebar), Supabase clients, auth (email + magic link; OAuth optional), onboarding (skippable steps), profile basics, Home dashboard v1 (greeting, check-in, affirmation, goals), base migrations and RLS, CI | Typecheck, lint and build pass; pgTAP RLS tests pass; Playwright: sign-up → onboarding → check-in |
| **2. Journey**            | Journal (CRUD, tags, search, calendar, favourites, images), mood and sleep tracking, goals, daily journey items (complete, skip, reschedule, save), progress charts                                                                                                                               | Journal privacy tests (user B can't read user A's entries); completion flows covered by E2E tests |
| **3. AI**                 | Gateway, Companion chat (streaming, persisted), consent UI, journal insights, daily recommendations, programme generation saved to Journey, pgvector RAG                                                                                                                                          | Mocked-provider unit tests; consent enforcement tests; rate-limit tests                           |
| **4. Studios**            | Breathing visualiser, meditation, yoga, sleep, sound player (timer, Media Session API)                                                                                                                                                                                                            | Player and timer tests; responsive checks                                                         |
| **5. Nutrition**          | Recipes, food diary, AI meal planner, shopping lists, allergy validation                                                                                                                                                                                                                          | Allergy-conflict tests that must never pass a conflicting food                                    |
| **6. Discovery**          | Library and CMS fields, news feed (scheduled ingest), podcasts (Apple and Spotify search, external links), natural therapies (with evidence levels), affirmations and shareable cards                                                                                                             | Ingest jobs tested against recorded fixtures                                                      |
| **7. Engagement + admin** | Challenges (no punitive streaks), nature and detox, admin portal (all content types, uploads, draft/publish/archive, users)                                                                                                                                                                       | Admin route and RLS denial tests for ordinary users                                               |
| **8. Production**         | Security review, policy audit, performance, accessibility, Vercel environments, migration runbook, data export and deletion verification                                                                                                                                                          | Release checklist signed off                                                                      |

Each phase ends with a report of what was built, files and migrations, configuration needed, test results and a confirmed green build, as the spec requires.

## 4. Required credentials & external setup

| Need                                           | Variable(s)                                                                                                                                                  | Needed by                                                        | Notes                                                                        |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Supabase project (dev; later preview and prod) | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server only), `SUPABASE_DB_PASSWORD` / access token for migrations | Phase 1 deploy (local dev and tests can run on a local Supabase) | Enable the `pgvector` extension by Phase 3                                   |
| Vercel project                                 | Linked repo; environment variables per environment                                                                                                           | Phase 1 deploy                                                   | Preview to dev DB; production to prod DB                                     |
| Anthropic API                                  | `ANTHROPIC_API_KEY`, `AI_PROVIDER`, `AI_MODEL`                                                                                                               | Phase 3                                                          | Embeddings need a provider too (Voyage or OpenAI), so a second key is likely |
| Email (auth mail)                              | Supabase SMTP, e.g. Resend                                                                                                                                   | Before real users                                                | Supabase's built-in mailer is rate-limited                                   |
| Podcasts                                       | Apple iTunes Search (no key); `SPOTIFY_CLIENT_ID` / `SECRET`                                                                                                 | Phase 6                                                          | Metadata and external links only, no in-app streaming of third-party audio   |
| News and research                              | e.g. PubMed E-utilities (`NCBI_API_KEY`, optional), Europe PMC (no key), curated RSS list                                                                    | Phase 6                                                          | Source list needs your editorial approval                                    |
| Nutrition data                                 | USDA FoodData Central (`FDC_API_KEY`) or Edamam                                                                                                              | Phase 5                                                          |                                                                              |
| Speech-to-text / text-to-speech                | Browser Web Speech first (no key); optional server provider                                                                                                  | Phase 2 / 4                                                      |                                                                              |
| Photography                                    | Your own library, or the Unsplash API (`UNSPLASH_ACCESS_KEY`) with attribution                                                                               | Phase 1                                                          | No real photography exists in the reference                                  |
| Media (video and audio)                        | Supabase Storage; optionally Mux or Cloudflare Stream for video                                                                                              | Phase 4                                                          | Large yoga video is better on a video host                                   |
| Apple Health                                   | Not possible from a web app                                                                                                                                  | —                                                                | Needs a native iOS companion; documented as future work                      |

## 5. Risks & open decisions

1. **Real content.** The spec rules out fake data presented as real, and the library, recipes, yoga videos, meditations and natural-therapy pages all need genuine editorial or media content. The plan is to build the CMS and show honest empty states, with an option for **clearly labelled draft seed content** that an editor reviews before publishing.
2. **Medical and regulatory positioning.** AI, insights and natural therapies stay educational and non-diagnostic, with crisis signposting. Journal and wellbeing data is likely UK GDPR "special category" (health) data, which needs explicit consent, a lawful basis, a DPIA, and EU/UK data residency for the Supabase region (London `eu-west-2`).
3. **Subscriptions.** The spec includes subscription management but no payment provider. Stripe is suggested, but the tiering isn't defined.
4. **Scope.** Eight phases is a multi-week build. Each phase is delivered as a working, tested increment on this branch.
