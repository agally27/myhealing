# Phase 4: Studios report

_Completed 2026-12-05 on branch `claude/myhealing-platform-spec-d5aslx`._

Scope, as agreed: build every studio feature that needs no recordings. Add upload-ready audio storage and a player with honest empty states. Defer video hosting.

## What was implemented

**Explore** now opens with five live studios: Breathe, Meditate, Yoga, Sleep and Sounds. The areas still to come (Nutrition, Library, Natural therapies, Research & news, Podcasts) are labelled "Coming soon". The studios share a section nav and a back link to Explore.

| Studio       | Details                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Breathe**  | Four patterns: box (4-4-4-4), longer exhale (4-6), coherent (5.5-5.5) and 4-7-8, which carries a caution about lightheadedness. Sessions last 1, 2, 3, 5 or 10 minutes. An animated circle grows and softens with the breath, with optional soft tones at each phase change. Screen readers hear each phase. With reduced motion, a still progress bar replaces the animation. A GP caution about breath holds is shown. |
| **Meditate** | A silent timer of 5–30 minutes with start and end bells. Interval bells and a background soundscape are optional. It can be paused and resumed. Ending early still saves the time sat, if it's a minute or more. Guided recordings appear below the timer once published.                                                                                                                                                |
| **Yoga**     | Lists published yoga activities from the library. Each practice turns its instructions into step-by-step cards. The member moves on themselves or chooses a pace of 30, 45 or 60 seconds per step, with a soft bell. A safety note is shown. If no yoga is published, the page says practices are on their way.                                                                                                          |
| **Sleep**    | A 5-step wind-down of about 8 minutes that advances on its own, with a bell. Sleep sounds have a "stop after" timer of 15–90 minutes and fade out gently over the last 20 seconds. A sleep-recordings shelf and a link to the sleep log are included.                                                                                                                                                                    |
| **Sounds**   | Four soundscapes generated in the browser (Deep hush, Gentle hush, Slow swell, Airy hush), with volume control and an optional timer. Recorded soundscapes appear here once published.                                                                                                                                                                                                                                   |

How it works:

- **Audio engine** (`features/studios/audio/engine.ts`):
  - Bells and soundscapes are made with the Web Audio API, so nothing is downloaded. They are described as shaped noise, not as recordings of nature.
  - Audio is routed through an `<audio>` element, so the Media Session API gives lock-screen and headphone controls where the browser supports them.
  - The screen is kept awake during a session (Wake Lock) where supported.
- **Clock:** sessions use wall-clock time, so they stay accurate when the tab is in the background.
- **Progress:**
  - Sessions of a minute or more are saved, and the member sees "Saved to your progress."
  - A database trigger turns each saved session into an activity completion, so Progress and streaks count studio practice with no extra code. Sleep and sound sessions count as "relaxation".
  - Each studio shows "Last 7 days: N sessions · M minutes".
- **Recordings:**
  - A track appears only once an editor publishes it, with its credit and licence shown.
  - Files sit in a private bucket and play through 3-hour signed URLs.
  - Playing a recording to the end saves it as practice.
- **Data rights:** the export is now format **v4** and includes practice sessions. Account deletion cascades to them.

**Deferred:** video hosting, and any recorded or guided audio content. The storage and player are ready, but no recordings exist yet. Nothing is faked in their place.

## Database changes

Migration: `supabase/migrations/20261205000400_studios.sql`

- **`practice_sessions`**
  - Columns: `studio` (breathing, meditation, yoga, sleep or sound), `practice`, `planned_seconds`, `completed_seconds` (capped at 6 hours) and `session_date`.
  - RLS: owner select, insert and delete only. There is no update, so a session can't be edited after it's saved.
- **`activity_completions.practice_session_id`**: unique, and cascades when the session is deleted.
- **Trigger `record_practice_completion`**: security definer. For a session of 60 seconds or more, it inserts the matching completion. The minutes are rounded and clamped to 1–600.
- **`audio_tracks`**
  - Editorial table: title, studio, duration, a validated `storage_path`, MIME type, credit, licence, and the `content_status` workflow.
  - "Published" requires a `published_at` date.
  - Members read only published tracks; editors manage them.
- **Storage bucket `studio-audio`**
  - Private, 100 MB limit, audio MIME types only.
  - Members can read only files that belong to a published track. Editors can upload, replace and delete.

## Files

- **Feature module:** `src/features/studios/`
  - Pure engines: `breathing.ts`, `timer.ts`, `wind-down.ts`.
  - `audio/engine.ts`, `hooks.ts` (session clock, wake lock, reduced motion), `schemas.ts`, `actions.ts`, `nav.ts`.
  - `server/service.ts`.
  - `components/`: breathing studio, meditation timer, soundscape player, step player, track list, week summary, session controls, `use-log-practice`.
- **Routes:** `src/app/(app)/explore/(studios)/`, containing `layout.tsx`, `breathe`, `meditate`, `yoga`, `yoga/[slug]`, `sleep` and `sounds`.
- **Changed:**
  - `src/app/(app)/explore/page.tsx`, `src/lib/routes.ts`.
  - `src/features/account/server/export.ts` (v4).
  - `src/types/database.ts` (regenerated).
  - README.
- **Tests:**
  - `tests/unit/studios.test.ts`
  - `tests/e2e/studios.spec.ts`
  - `supabase/tests/database/04_studios.test.sql`
  - `tests/e2e/companion.spec.ts` now expects export v4.

## Configuration needed (your side)

1. **Apply the migration** to each hosted project: `npx supabase db push`. It creates the `studio-audio` bucket and its policies.
2. **Publish yoga practices.** The Yoga studio lists published library activities in the `yoga` category. Review and publish the draft seed content, or add your own.
3. **Recordings (optional, whenever you have them):**
   - Upload each file to `studio-audio` under `<studio>/<file>`.
   - Insert an `audio_tracks` row with credit and licence, then publish it. The steps are in the README.
   - Only use recordings you own or are licensed to use.
   - The Phase 7 admin dashboard will replace this manual step.
4. **Privacy notice:** add practice sessions to the list of data stored. They are kept until the member deletes their account, and are included in the export.

## Tests run

| Suite                   | Result                                                                                                                                                                                                                                                                                                |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Typecheck, lint, format | Clean                                                                                                                                                                                                                                                                                                 |
| Unit (Vitest)           | **82 passed**, 11 new: the breathing engine (phase timing, fullness, cycles, finishing, unknown-pattern fallback), timer helpers (bell times, clock and spoken formats, instruction steps) and practice-log validation.                                                                               |
| Database (pgTAP)        | **119 passed**, 20 new. They check: owner-only sessions, no updates, completions created only for sessions of 60 seconds or more, the right category and minutes, cascade on delete, members seeing only published tracks and their files, members unable to upload, and editors managing everything. |
| End-to-end (Playwright) | **60 passed** across desktop and mobile. That includes 7 new studio tests, each run on both (see below).                                                                                                                                                                                              |
| Build                   | `next build` passes                                                                                                                                                                                                                                                                                   |
| Visual check            | Every studio page, plus the breathing, meditation and yoga sessions while running. Checked in light and dark, on desktop and mobile (36 screenshots). No console errors and no horizontal overflow.                                                                                                   |

The new studio E2E tests use Playwright's fake clock to fast-forward real sessions. They cover:

- Explore links to every studio.
- The breathing guide follows the box pattern and saves a session, which creates a completion; the 7-day summary then updates.
- The still version with reduced motion.
- The meditation timer: countdown, pause that holds time, resume, then end early and save.
- A yoga practice auto-advancing at the chosen pace and saving.
- Sleep sounds stopping after 15 minutes and counting as 15 relaxation minutes.
- A published recording playing from private storage through a signed URL, while a draft stays hidden.

**Not tested automatically:** what the sound actually sounds like, and lock-screen controls on real phones. Browsers in CI play silent audio. Please listen on a phone and a laptop, and adjust volumes or tones to taste.

## Errors found and fixed

- **Lint (React compiler rules):**
  - The step player read a ref during render and set state inside an effect. It now keeps the step start time in state, and advances from the clock's tick callback (`useEffectEvent`).
  - The reduced-motion hook now uses `useSyncExternalStore`.
  - Unescaped apostrophes were fixed.
- **Test-only issues:**
  - "Saved to your progress." also appears in hint text, so tests now match the toast exactly.
  - "5 min" also matched "15 min".
  - A bulk insert sent `null` for a column that should use its default (`defaultToNull: false`).
  - A storage count picked up files left behind by an earlier run; it now counts only the test's own files.
