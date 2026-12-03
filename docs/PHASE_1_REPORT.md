# Phase 1 — Core application: report

_Completed 2026-12-03 on branch `claude/myhealing-platform-spec-d5aslx`._

## What was implemented

| Area                    | Details                                                                                                                                                                                                                                                       |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Scaffold**            | Next.js 16.5 (App Router, Cache Components + Partial Prefetching), React 19.3, TypeScript strict, Tailwind 4, shadcn/ui (Radix), Lucide                                                                                                                       |
| **Design system**       | Spec palette as tokens, light and dark themes plus a system option and toggle. Fonts: Young Serif, Nunito Sans and Caveat (from the reference app). Pill buttons, soft cards, organic animated backdrop that respects reduced motion, WCAG-tuned text colours |
| **Navigation**          | Five primary sections: sidebar on desktop, bottom tab bar and top bar on mobile. Secondary navigation component used in Profile                                                                                                                               |
| **Authentication**      | Email and password, magic link, forgot/reset password, PKCE callback plus `token_hash` confirm route, sign-out. Open-redirect-safe `?next=`. Enumeration-safe messages. Passwords need 10+ characters with letters and digits                                 |
| **Route protection**    | `proxy.ts` refreshes the session and gates protected paths. A server-side Data Access Layer (`requireUser` / `requireMember`) re-checks everywhere. Members are kept in onboarding until they finish or skip it                                               |
| **Onboarding**          | Eight steps, each skippable, saved step by step: name and timezone, goals, interests, lifestyle and time, practice experience, diet and the 14 UK allergens plus custom entries, content formats, AI consent (all off by default)                             |
| **Home dashboard**      | Greeting and date in the member's own timezone, daily check-in (mood, energy, stress, sleep, note), affirmation of the day, goals with completion, a 7-day snapshot with an accessible table, and section show/hide                                           |
| **Profile**             | Overview, details (name, timezone), all preferences, goal management (achieve, archive, restore, delete), Privacy & AI (consent scopes, JSON data export, account deletion), legal links, UK support lines, sign-out                                          |
| **Safety**              | UK crisis signposting (Samaritans, Shout, NHS 111, 999) shown automatically after a very low mood or very high stress check-in. Wellbeing disclaimer page. "Not clinical measurement" labels on charts                                                        |
| **Security**            | RLS on every table, secret key used only server-side, audit log (export, deletion, AI-consent changes), security headers, Zod validation on all input                                                                                                         |
| **Honest placeholders** | Journey, Explore and Companion show their planned areas marked "Coming soon", with nothing pretending to work                                                                                                                                                 |

## Database changes

Migration `supabase/migrations/20261203000100_core_foundation.sql`:

- **Enums:** `app_role`, `content_status`.
- **Tables:** `profiles`, `user_roles`, `user_preferences`, `ai_permissions`, `wellness_goals`, `daily_checkins`, `affirmations`, `audit_log`.
- **Functions:**
  - `has_role()`: security definer; admin implies editor.
  - `daily_affirmation(date)`: returns one published affirmation for the day.
  - `handle_new_user()`: trigger that creates the profile, preferences and AI permissions rows.
  - `set_updated_at()`.
- **Policies:**
  - Private tables are owner-only.
  - Admins can read profiles but **not** check-ins or goals.
  - Members can read only published affirmations; editors manage them.
  - Audit log is admin-read only and written only through the service role.
  - Client roles start from revoked privileges and are granted column-level access, so `profiles` updates are limited to safe columns.
- **Seed:** `supabase/seed.sql` adds 12 affirmations **as drafts** for editorial review. It is local only and never pushed.

## Tests

| Suite                                                                                                                        | Result       |
| ---------------------------------------------------------------------------------------------------------------------------- | ------------ |
| TypeScript (`npm run typecheck`)                                                                                             | ✅           |
| ESLint, Prettier                                                                                                             | ✅           |
| Unit (Vitest): dates/timezones, schemas, check-in rules, dashboard sections                                                  | ✅ 21 passed |
| Database permissions (pgTAP): anonymous access, cross-member isolation, role escalation, constraints, editor and admin scope | ✅ 31 passed |
| End-to-end (Playwright, desktop + Pixel 7): see below                                                                        | ✅ 22 passed |
| Production build                                                                                                             | ✅           |

The end-to-end suite covers:

- Sign-up validation, then full onboarding, check-in, goal completion, sign-out and sign-in again.
- Route protection, wrong-password handling, and guest-only redirects.
- The export API: 401 when signed out, and no cross-user data leakage.
- Account deletion, with cascade and audit verified.
- AI consent changes.
- Draft and published affirmations.
- Responsive navigation and no horizontal overflow.

CI (`.github/workflows/ci.yml`) runs all of the above, plus a check that the generated types are up to date.

## Configuration required from you

1. **Supabase projects** (dev/preview and production, London region):
   - Run `supabase link` then `supabase db push`.
   - Enable email confirmation and set the same password policy as local.
   - Set the redirect URL to `https://<domain>/auth/callback`.
   - Configure custom SMTP.
2. **Vercel project:** set `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY` per environment.
3. **Editorial:** review and publish the draft affirmations (Studio or SQL until the admin portal arrives in Phase 7).
4. **Legal:** the privacy notice and terms are marked **draft pending legal review**. The terms state an 18+ age requirement, which is an assumption for you to confirm.
5. **Stripe:** the Profile page shows "free plan"; pricing will be wired in later as agreed.

## Known limitations and next steps

- No photography yet: the design uses organic shapes until licensed imagery or your own photos are supplied.
- Storage buckets (avatars, journal media) arrive with Phase 2. Account deletion has a marked hook to remove storage objects at that point.
- Phase 2 next: journal, mood history, sleep, daily activities and progress.
