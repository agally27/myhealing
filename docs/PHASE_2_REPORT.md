# Phase 2: Personal journey report

_Completed 2026-12-03 on branch `claude/myhealing-platform-spec-d5aslx`._

## What was implemented

All of this lives under **My Journey**, which has its own section navigation: Today · Journal · Mood · Sleep · Progress · Activities · Saved.

| Area                | Details                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Today's journey** | "Plan my day" builds a short plan with a rule-based engine (`features/journey/engine.ts`). It weighs your goals, interests and preferred activities, today's check-in (energy, stress, sleep), the time of day and what you recently completed or skipped. It respects your daily time budget and picks one activity per category. Each suggestion shows the reason it was chosen. You can complete, skip, bring back, move (tomorrow, the day after or in a week) or remove items. "Suggest more" tops the plan up without duplicates. |
| **Activities**      | A catalogue with category filters, a detail page with step-by-step instructions and a safety note, "Add to today", and saving to favourites (the **Saved** page).                                                                                                                                                                                                                                                                                                                                                                       |
| **Journal**         | Seven entry types, each with a gentle prompt. Optional title and mood, up to 10 tags, and dates back up to a year. **Private entries** are never shared with the AI or used for insights. Also: favourites, full-text search (stemmed, so "heron" finds "herons"), tag and favourite filters, a calendar view, edit and delete.                                                                                                                                                                                                         |
| **Journal photos**  | Up to 6 per entry. They are resized in the browser, which also strips EXIF and GPS location data. The server checks each file's real type from its first bytes before storing it in a private bucket. Photos are shown through 1-hour signed URLs and deleted with their entry.                                                                                                                                                                                                                                                         |
| **Voice-to-text**   | The "Dictate" button uses the browser's own speech recognition and only appears where the browser supports it. A note explains that the browser provider may process the audio.                                                                                                                                                                                                                                                                                                                                                         |
| **Mood history**    | 7, 30 or 90 days. A mood/energy/stress line chart, typical values in words, gentle observations, and your check-in notes. UK support lines appear if mood has been consistently low.                                                                                                                                                                                                                                                                                                                                                    |
| **Sleep**           | Log a night (bedtime, wake time, quality, notes); logging the same night again updates it, and duration across midnight is calculated by the database. A 14-night chart, your average and usual bedtime, and observations based on the NHS guideline of 7 to 9 hours. Delete is supported, and a "speak to your GP" note is included.                                                                                                                                                                                                   |
| **Hydration**       | A glasses-of-water counter (NHS: 6 to 8 a day) on Today and Home.                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| **Progress**        | 7 or 30 days. Tiles (activities, minutes, check-in days, journal entries, average sleep, water days), activities per day, a by-type breakdown, and celebratory, non-clinical reflections such as your current streak and goals achieved.                                                                                                                                                                                                                                                                                                |
| **Home**            | New "Today's journey" and "Water today" sections. Members who customised Home in Phase 1 still see them.                                                                                                                                                                                                                                                                                                                                                                                                                                |
| **Charts**          | A shared `TrendChart`: thin marks with rounded ends, one axis, a legend for two or more series, a hover and keyboard (arrow keys) tooltip, and a "Show as table" view. Colours come from the validated palette in a fixed order (mood, energy, stress).                                                                                                                                                                                                                                                                                 |
| **Data rights**     | The export now covers all new tables, as format v2. Account deletion now removes the member's storage objects first.                                                                                                                                                                                                                                                                                                                                                                                                                    |

## Database changes

Migration: `supabase/migrations/20261203000200_personal_journey.sql`

- **Tables:**
  - `journal_entries` has a generated, weighted `search_vector` with a GIN index.
  - `journal_tags` and `journal_entry_tags`: composite foreign keys mean an entry can only use its owner's tags.
  - `journal_media`: the path must be `<user>/<entry>/…`; only JPEG, PNG or WebP up to 5 MB.
  - `sleep_records` has a generated `duration_minutes`.
  - `hydration_records`, `activities` (editorial, with draft/published status), `journey_items`, `activity_completions`, `favourites`.
- **Functions and triggers:**
  - `set_journal_entry_tags()` (security invoker) normalises tags and replaces them atomically.
  - A completion-sync trigger writes and removes `activity_completions`. Members can read completions but never write them.
  - A trigger stops a journey item's activity or owner from changing once created.
- **Policies:**
  - Owner-only CRUD on all personal tables.
  - Activities: members can read published ones; editors manage them.
  - A journey item can only reference a published activity.
  - Editors and admins **cannot** read journals, sleep or other personal data.
- **Storage:** a private `journal-media` bucket with owner-folder policies.
- **Seed:** 24 practical, low-risk activities added **as drafts** for editorial review.
  - `npm run db:dev-publish` publishes them for local preview only; it refuses any non-local database.

## Tests

| Suite                                                                                                                                                               | Result                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| TypeScript, ESLint, Prettier                                                                                                                                        | ✅                    |
| Unit (Vitest): journey engine, journal schemas and tags, image type detection, sleep maths and observations, progress summaries, calendar dates, dashboard sections | ✅ 45 passed (was 21) |
| Database permissions (pgTAP): Phase 2 suite with 38 new tests                                                                                                       | ✅ 69 passed          |
| End-to-end (Playwright, desktop and Pixel 7)                                                                                                                        | ✅ 32 passed (was 22) |
| Production build                                                                                                                                                    | ✅                    |

The new pgTAP tests cover:

- Cross-member isolation on every new table and on storage, including listing another member's files.
- Composite foreign keys, the media path and MIME type checks, and limits on tags, sleep and hydration.
- That drafts can't be planned, an item's activity can't be swapped, completions are written by the trigger only and can't be inserted directly, and editors and admins can't read journals.

The new E2E tests cover:

- Planning a day, completing an item (and the completion record it creates), rescheduling, and seeing the plan on Home and Progress.
- Saving and adding activities; drafts return 404.
- The full journal flow: a private entry, tags, a photo upload (checked in storage), search and filters, the calendar, another member getting 404, edit, and delete (photo removed from storage).
- Sleep logging and its table view, hydration, and mood history.
- Export completeness, and account deletion removing photos.

I also checked screenshots of every new page at desktop and mobile sizes: no console errors, no server errors and no horizontal overflow.

### Fixed along the way

- Production build failure: dynamic routes such as `/journey/journal/[id]` couldn't prerender because the navigation read `usePathname()` outside `<Suspense>`. Each nav now renders a static shell and streams the active state in.
- Server Action body limit raised to 4 MB, safely under Vercel's 4.5 MB limit, because photos are resized in the browser first.

## Configuration needed from you

1. **Apply the migration** to each hosted Supabase project with `npx supabase db push`. It also creates the private `journal-media` bucket.
2. **Editorial review:** the 24 activities and 12 affirmations are drafts. Review the wording (particularly the movement and yoga safety notes), then publish them in Supabase Studio or with SQL until the admin portal arrives in Phase 7:
   `update activities set status = 'published', published_at = now(), review_note = null where slug in (...);`
3. **Privacy notice:** add journal photos (stored privately in the UK/EU region you choose) and browser dictation (third-party processing by the browser vendor) to the draft privacy notice.

## Known limitations and next steps

- Journal entries older than a year can't have their date edited, because the date validation applies to updates too. Low impact; can be relaxed later.
- "Programmes" and "Challenges" (7, 14 and 30-day journeys) are not built yet. They belong with the AI-generated programmes in a later phase, so they are no longer advertised as "coming soon" on the Journey page.
- The planner is rule-based by design. The AI companion (Phase 3) will only use journal, mood and sleep data where the member has granted the matching consent, and never their private entries.
- E2E tests create `e2e-*` published activities in the local database; `npm run db:reset` removes them.
