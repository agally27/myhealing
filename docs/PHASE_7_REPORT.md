# Phase 7: Challenges, nature & detox, admin portal report

_Completed 2026-12-05 on branch `claude/myhealing-platform-spec-d5aslx`._

## What was implemented

### For members: Explore → Challenges & balance

| Area                    | Details                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Challenges**          | Editor-written challenges of 3–30 days, each with a prompt per day and an optional linked activity. Themes: nature, digital detox, movement, mindfulness, sleep, nourish, connection and gratitude. **There are no streaks and nothing is punitive.** Days can be done in any order, each with an optional private note. "Next up" is simply the first day not yet done, and the page says that missing a day resets nothing. |
| **Runs**                | A member can pause a challenge and carry on later with all progress kept. When every day is done, the run completes automatically. Undoing a day re-opens it. A completed challenge can be started again as a new run, and earlier runs are kept.                                                                                                                                                                             |
| **Time in nature**      | A private log of setting, activity, minutes, how it felt and something noticed. The page shows this week's total next to the 120-minutes-a-week evidence (White et al., _Scientific Reports_ 2019, with a DOI link). The evidence is described as an association, not a target.                                                                                                                                               |
| **Screen-free time**    | "Detox" here means **digital** detox only, never detox diets. Members log phone-free, social-free, screen-free or notifications-off time, with an intention, what they did instead and how it felt.                                                                                                                                                                                                                           |
| **Progress**            | Nature and screen-free logs create `activity_completions` rows through a database trigger, as nature and relaxation, so they count on the Progress page. Deleting a log removes its row.                                                                                                                                                                                                                                      |
| **Export and deletion** | The export is now format **v7**, adding challenge runs and check-ins, nature sessions and screen-free sessions. Account deletion removes all of them.                                                                                                                                                                                                                                                                         |

### For staff: the admin portal at `/admin`

Editors see an "Editor tools" link on their Profile. Members who aren't staff get a "not found" page on every `/admin` path, and signed-out visitors are sent to sign in.

| Area                        | Who     | Details                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| --------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Overview**                | Editors | Counts per content type (draft, published, archived), news waiting for review, and sources whose last fetch failed.                                                                                                                                                                                                                                                                                                                              |
| **Content (all types)**     | Editors | Activities, affirmations, challenges (with days), recipes (with ingredients and allergens), library articles and natural therapies (with references and reviewer), studio audio, and news sources. Each type has a list with status filters, a create form, an edit form, an editor's note that members never see, the publishing rules shown next to the form, and a "View as a member" link.                                                   |
| **Draft, publish, archive** | Editors | Publish, unpublish (back to draft) and archive. Archiving something published asks for confirmation. **Delete is only offered for items that were never published.** Anything members may have saved, planned or started is archived instead. The first publish date is kept.                                                                                                                                                                    |
| **Rules from the database** | Editors | The database enforces the publishing rules: a challenge needs a prompt for every day, recipes need allergens reviewed and diet labels that match their allergens, and articles and therapies need a reviewer and references. Each rule's error is shown to the editor in plain English.                                                                                                                                                          |
| **Audio uploads**           | Editors | The browser reads the file's duration, then uploads it **straight to the private `studio-audio` bucket** through a one-time signed URL. Files never pass through a Vercel function, so Vercel's 4.5 MB request limit doesn't apply. Allowed formats are MP3, M4A, AAC, OGG, WebM and WAV, up to 100 MB. Deleting a draft track also deletes its file.                                                                                            |
| **News review**             | Editors | Publish or hide draft items from sources that aren't set to auto-publish.                                                                                                                                                                                                                                                                                                                                                                        |
| **Members**                 | Admins  | Search by email, name or user id. The list shows only email, display name, joined date, last sign-in, whether onboarding is done, and roles. **No private data is shown.** Admins can grant or remove the editor and admin roles, but can't remove their own admin role. They can delete a member's account (not their own, and not another admin's) only after typing that member's email exactly. The audit log records only the ids involved. |
| **System**                  | Admins  | The same readiness report as `/api/health` (configuration, database, migrations), with no secret values, and the last 50 audit log entries.                                                                                                                                                                                                                                                                                                      |

## Database changes

Migration: `supabase/migrations/20261209000700_engagement_admin.sql`

- **`challenges`:** slug, title, summary, description, theme, `duration_days` (3–30), status, `published_at`, `review_note`.
- **`challenge_days`:** `day_number` (1–30), title, prompt, optional `activity_id`, unique per challenge.
  - A challenge can't be published unless it has exactly one day for each of its days.
  - A published challenge can't lose a day.
  - No day can be numbered beyond the challenge's length.
- **`challenge_enrolments`:** status active, completed or left.
  - A member can have at most one active run per challenge.
  - Members can only join published challenges.
  - Members can update only `status` (column grant), and only between active and left.
- **`challenge_checkins`:** a composite foreign key to `(enrolment_id, user_id)`, so a member can never check in on someone else's run. Unique per day.
  - A trigger completes or re-opens the run.
  - A left run must be rejoined before checking in.
- **`nature_sessions`** and **`detox_sessions`:** owner-only logs.
- **`activity_completions`:** gains `nature_session_id` and `detox_session_id`, filled by trigger.
- **RLS:**
  - Challenges and days follow the content pattern: members read published content, editors have full CRUD, and anonymous users see nothing.
  - Runs, check-ins and logs are owner-only.
- **Admin functions:**
  - `admin_list_members` and `admin_set_role` are security definer functions. They check the admin role inside the database and refuse everyone else with 42501. `admin_set_role` blocks self-demotion and writes the audit entry.
  - `replace_recipe_ingredients`, `replace_content_references` and `replace_challenge_days` run as the caller (RLS applies) with an editor check. They save a whole list in one transaction, so a failed rule never leaves half an edit.
- **Seed (local only, drafts):** "Seven days outside" (nature, 7 days) and "Phone-free evenings" (digital detox, 5 days).

`EXPECTED_MIGRATION` in the health check is now `20261209000700`.

## Files

- **Engagement:** `src/features/engagement/` (options, schemas, nav, actions, `server/service.ts`, components for challenge days, log forms and delete buttons). Pages are in `src/app/(app)/explore/(engage)/`: `challenges`, `challenges/[slug]`, `nature` and `detox`.
- **Admin:** `src/features/admin/`:
  - `content-types.ts`: one definition per content type (fields, child rows, publishing rules, public link).
  - `validation.ts`: form and row schemas, and the plain-English database errors.
  - `nav.ts`, `actions.ts`.
  - `server/guard.ts`, `server/content.ts`, `server/members.ts`.
  - Components: content form, audio upload, rows editor, status controls, member controls, news item controls and content editor.
- **Admin pages:** `src/app/(app)/admin/`: overview, `content/[type]`, `content/[type]/new`, `content/[type]/[id]`, `news`, `users` and `system`.
- **Shared:**
  - `src/components/shared/action-button.tsx`.
  - `src/lib/supabase/browser.ts`: a browser client with the publishable key, used only for signed uploads.
  - `src/server/account-deletion.ts`: one deletion path for both self-service and admin erasure.
- **Changed:** Explore hub, Profile, export v7, account deletion, routes (`/admin` is protected), the seed, the dev-publish script, the health check and regenerated types.
- **Tests:**
  - `tests/unit/engagement-admin.test.ts`
  - `supabase/tests/database/08_engagement_admin.test.sql`
  - `tests/e2e/admin.spec.ts`, `tests/e2e/engagement.spec.ts`

## Configuration needed (your side)

1. **Apply the migration** to each hosted project with the **Database migrations** GitHub Action (see `docs/DEPLOYMENT.md`). Until you do, `/api/health` reports `migrations: fail`.
2. **Make yourself an admin** once, in the Supabase SQL editor. Find your uuid under Authentication → Users, then run:
   ```sql
   insert into public.user_roles (user_id, role) values ('<your uuid>', 'admin');
   ```
   From then on, grant and remove editors in **Admin → Members**.
3. **Upload size:** the bucket allows 100 MB, but Supabase's **Free plan caps uploads at 50 MB**. Check the global limit under Storage → Settings, or keep recordings under 50 MB.
4. **Content:** hosted projects start empty. Use the admin portal to add and review challenges, recipes, articles, therapies and audio, then publish them. The seed challenges exist locally only.
5. **Privacy notice:** add challenge runs and notes, time-in-nature and screen-free logs, and that staff can see a member's email, display name, join and last sign-in dates and roles in the admin member list.

## Decisions worth checking

- **Delete only before first publish, archive after.** This protects members' journeys, saved items, meal plans and challenge progress.
- **No streaks in challenges.** Days in any order, pause and carry on, start again. The existing Progress streak is unchanged.
- **Detox means digital detox.** The app has no detox diets or cleanses.
- **Nature time uses the 120-minute evidence as context, not a goal,** and cites the study.
- **Admin erasure needs the email typed exactly** and can't be used on admins or on yourself. The audit entry holds ids only.
- **Roles are changed only by admins, through a database function** that re-checks the caller's role, so a forged request from the browser can't grant a role.
- **Audio goes from the browser to private storage directly,** so large files work on Vercel.

## Tests run

| Suite                   | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Typecheck, lint, format | Clean                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Unit (Vitest)           | **210 passed**, 12 new: challenge progress, weekly nature totals, minute formatting, admin form and row validation, plain-English database errors, and `/admin` route protection.                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Integration             | **4 passed** (unchanged)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Database (pgTAP)        | **230 passed**, 49 new: publishing rules for challenges, single active run, joining only published challenges, members can't edit `completed_at`, no check-ins on another member's run or a left run, auto-complete and re-open, owner-only logs, progress triggers. **RLS and function denial for ordinary users:** members can't write content, list members or set roles (42501), and can't call the replace functions. Admins can't demote themselves.                                                                                                                                                             |
| End-to-end (Playwright) | **120 passed** across desktop and mobile, 24 of them new. **Admin route denial for ordinary members:** every `/admin` path, including the members and system pages, shows "not found" to a member, and signed-out visitors are redirected. Editors can't reach Members or System. Also covered: building and publishing a challenge (blocked until every day has a prompt), article references and reviewer, recipe allergen rules, a real audio upload to storage, news review, admin roles, erasure with email confirmation, the System page, challenges end to end, and nature and screen-free logs with export v7. |
| Build                   | `next build` passes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

**This meets the Phase 7 exit criterion: admin route and RLS denial tests for ordinary users.**

**Still not tested against the live Anthropic API,** as in earlier phases (no key in this environment).

## Errors found and fixed

- **Publishing a challenge failed for editors** because the completeness check couldn't call its helper. The check now runs as security definer.
- **`admin_list_members` had an ambiguous column** (`email`), fixed with `#variable_conflict use_column`. Search by user id was added so erasure can find a member exactly.
- **Members could not be stopped from editing `completed_at` with a policy alone,** so updates are limited by a column grant (status only).
- **New recipes couldn't be created** because required number fields started empty and the browser blocked the form. Fields now have sensible defaults (2 servings, 0 minutes prep and cook, 7 days for a challenge).
- **Account deletion was duplicated** between self-service and admin. Both now use `deleteAccountCompletely`, which removes storage files first.
