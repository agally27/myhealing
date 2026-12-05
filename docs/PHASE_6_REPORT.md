# Phase 6: Learn & discover report

_Completed 2026-12-05 on branch `claude/myhealing-platform-spec-d5aslx`._

## What was implemented

Explore now has a **Learn & discover** section (Library · Natural therapies · News & research · Podcasts · Affirmations), replacing the last "Coming soon" cards.

| Area                  | Details                                                                                                                                                                                                                                                                                                                                                                                                                             |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Library**           | Editorial articles with topic filters and full-text search. Each article shows its author, reviewer and review date, reading time, an evidence level where it makes health claims, and numbered references. Articles can be saved.                                                                                                                                                                                                  |
| **Natural therapies** | A guide to therapies such as acupuncture, massage, St John's wort and aromatherapy. Each entry has an overview, an **evidence level with a plain-English explanation**, what the evidence says, what to expect, **safety** (always present, for example St John's wort interactions), advice on finding a registered practitioner, and references. A banner reminds members to talk to their GP and that this isn't medical advice. |
| **News & research**   | Two tabs. News comes from approved RSS/Atom feeds; research comes from a Europe PMC query. Each research item says what kind of study it is (meta-analysis, randomised trial, observational, preprint…) with a note on how much weight that carries. Items are shown as the source wrote them, with a link out. There are no AI summaries.                                                                                          |
| **Scheduled ingest**  | `/api/cron/ingest` runs daily at 05:17 UTC on Vercel Cron. It fetches every **enabled** source, stores new items (as drafts unless the source is set to auto-publish), keeps an editor's decision on an item it has seen before, drops items older than 365 days, and refreshes episodes of published podcasts. Each source's last status and error are recorded, and each run is written to the audit log.                         |
| **Podcasts**          | Curated shows with artwork, description, an editor's note and the latest episodes. Listening is on Apple Podcasts or Spotify, by link. Editors search Apple (and Spotify, if configured) at `/explore/podcasts/manage`, add a show as a draft, then publish or archive it. Publishing fetches its episodes straight away.                                                                                                           |
| **Affirmations**      | The published affirmations, by category, can be saved. Members can also write up to 100 of their own (private). **Shareable cards:** any published or own affirmation can be turned into an image (square or story size, three themes) to share with the Web Share API or download. The image is rendered on the server only from text the member is allowed to see; nothing from the URL is drawn on it.                           |
| **Saved & export**    | The Saved page has a "Reading & listening" section for articles, therapies and podcasts. The export is now format **v6**, with saved and own affirmations. Account deletion removes them.                                                                                                                                                                                                                                           |

## Database changes

Migration: `supabase/migrations/20261207000600_discovery.sql`

- **Enum `evidence_level`:** strong, moderate, emerging, traditional, insufficient.
- **`articles`:** plain-text body, topic, optional evidence level, author, reviewer, featured flag, status, generated `search` tsvector (GIN index).
  - Checks: published needs a date, and a named reviewer and review date.
- **`natural_therapies`:** overview, evidence level and summary (required), what to expect, safety (required), practitioner advice, reviewer. Same publishing checks.
- **`content_references`:** belongs to exactly one article or therapy; https links only; unique position per item.
  - Triggers: an article with an evidence level, and every therapy, needs at least one reference to publish; published content can't lose its last reference.
- **`news_sources`:** RSS or Europe PMC, news or research. `enabled` and `auto_publish` both default to **false**. Last fetch status and error.
- **`news_items`:** unique per source and GUID; research items must have a `study_type`.
- **`podcasts`** and **`podcast_episodes`:** unique per provider and external ID.
- **`user_affirmations`:** owner-only; either a saved published affirmation or the member's own text (1–280 characters). A restrictive policy allows saving published affirmations only.
- **`favourites`** now allows `article`, `therapy` and `podcast`.
- **RLS:** members read published content only, enabled sources only, references of published items only and episodes of published podcasts only. Editors (and admins) have full CRUD. Anonymous users see nothing.
- **Seed (local only, all draft):** 4 therapies and 2 articles with references (every URL checked live: NICE, NCCIH, NHS), plus 4 **disabled** proposed news sources: NIHR Evidence, DHSC (GOV.UK Atom), ScienceDaily Mind & Brain and a Europe PMC mind-body research query.

## Files

- **Integrations (server-only):** `src/server/integrations/`
  - `fetcher.ts`: https only, timeouts, 3 MB cap, typed errors.
  - `text.ts`: HTML-to-text, safe URLs, tracking-parameter removal, future dates clamped.
  - `feeds.ts` (RSS, RDF, Atom), `europepmc.ts`, `apple-podcasts.ts`, `spotify.ts`, `podcasts.ts`.
  - `ingest.ts`: `ingestNews`, `pruneNews`, `refreshPodcasts`, `runIngest`.
- **Cron:** `src/app/api/cron/ingest/route.ts`, `vercel.json`.
- **Cards:** `src/app/api/affirmations/card/route.tsx`, with the Young Serif font (OFL licence included) in `assets/fonts/`.
- **Feature module:** `src/features/discovery/`: options, body parser, nav, schemas, actions, `server/service.ts`, and components (evidence badge and panel, rich text, references, save buttons, own-affirmation form, share-card dialog, podcast artwork, podcast finder and editor controls).
- **Pages:** `src/app/(app)/explore/(discover)/`: `library`, `library/[slug]`, `therapies`, `therapies/[slug]`, `news`, `podcasts`, `podcasts/[id]`, `podcasts/manage`, `affirmations`.
- **Changed:** Explore hub, Saved page, Home affirmation card (links to affirmations), export v6, routes, `next.config.ts` (image hosts for Apple and Spotify artwork), `.env.example`, CI (integration tests step), dev-publish script, README and regenerated types. `src/components/shared/upcoming-areas.tsx` was removed, as nothing is "coming soon" any more.
- **Tests:**
  - `tests/fixtures/ingest/` (recorded responses, with a README)
  - `tests/unit/ingest-parsers.test.ts`, `tests/unit/discovery.test.ts`
  - `tests/integration/ingest.test.ts`
  - `supabase/tests/database/06_discovery.test.sql`
  - `tests/e2e/discovery.spec.ts`

## Configuration needed (your side)

1. **Apply the migration** to each hosted project: `npx supabase db push`.
2. **Set `CRON_SECRET`** in Vercel (production, at least 16 random characters, for example `openssl rand -hex 32`). Without it the cron endpoint refuses to run (503). Vercel sends it automatically to the cron job.
3. **Approve news sources.** All four seed sources are disabled. In Supabase Studio, set `enabled = true` on the ones you want. Leave `auto_publish = false` if you want an editor to review each item before members see it. Note: **NIHR Evidence's feed looked stale** (newest item July 2025), so it fetched nothing in the live test; check whether NIHR has moved the feed before enabling it.
4. **Review and publish the library and therapies.** Every article and therapy is a draft. A qualified reviewer checks the text and references, sets `reviewed_by` and `reviewed_at`, then publishes. The Phase 7 admin dashboard will make this easier.
5. **Podcasts:** grant yourself the editor role (see the README), then curate shows at `/explore/podcasts/manage`.
6. **Spotify (optional):** to add Spotify to the podcast finder, create an app in the Spotify developer dashboard and set `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET` in Vercel. Without them the finder searches Apple only and says Spotify isn't set up.
7. **Privacy notice:** add saved and own affirmations, saved articles, therapies and podcasts, and note that podcast artwork is fetched by our server (members' browsers don't contact Apple or Spotify until they follow a link).

## Decisions worth checking

- **News is shown as the source wrote it,** without AI summaries, so nothing is reworded or overstated.
- **Auto-publish is per source** and off by default.
- **Podcasts play on Apple or Spotify,** by link, rather than in the app. Embedding players would load third-party trackers.
- **Card images are made only from published or the member's own text,** so the endpoint can't be used to put arbitrary words under the myhealing name.
- **Europe PMC is searched over the last 60 days.** A sorted search across all dates took about 27 seconds and timed out; the windowed search takes under a second.
- **News is kept for 365 days,** then pruned.

## Tests run

| Suite                   | Result                                                                                                                                                                                                                                                                                                                                                                                                 |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Typecheck, lint, format | Clean                                                                                                                                                                                                                                                                                                                                                                                                  |
| Unit (Vitest)           | **189 passed**, 32 new. The parsers run against the recorded fixtures (RSS, Atom, Europe PMC, Apple search and lookup, Spotify), plus hostile inputs: DOCTYPE entity expansion, `javascript:` links, scripts and HTML in titles, future dates, non-feeds, oversized bodies, HTTP and network errors.                                                                                                   |
| Integration (new)       | **4 passed.** The whole ingest runs against local Supabase with a fixture fetcher: items stored once, drafts unless auto-publish, an editor's decision kept on the next run, a failing source recorded without stopping the others, old items pruned, and podcast episodes refreshed. **This is the Phase 6 exit criterion: ingest jobs tested against recorded fixtures.**                            |
| Database (pgTAP)        | **177 passed**, 30 new: publishing rules (reviewer, references, last reference), https-only references, study type for research, duplicates, RLS for members, editors and anonymous users, private affirmations, account deletion.                                                                                                                                                                     |
| End-to-end (Playwright) | **92 passed** across desktop and mobile, including 9 new discovery tests run on both: library search and evidence, therapies, news tabs and study types, saving, own affirmations and export v6, the share card (a real PNG checked), another member being refused a card of someone else's words, the cron endpoint's authentication, podcast curation by an editor and members being kept out of it. |
| Build                   | `next build` passes                                                                                                                                                                                                                                                                                                                                                                                    |
| Visual check            | Every new page in light and dark, on desktop and mobile, plus all six card variants (about 50 screenshots). No console errors and no horizontal overflow.                                                                                                                                                                                                                                              |

**About the fixtures:** the RSS, Atom, Europe PMC and Apple responses were **recorded from the real services** on 2026-12-05 (NIHR trimmed to 6 items; JSON pretty-printed). The **Spotify fixtures are hand-written** from Spotify's API reference, because no Spotify credentials were available. `tests/fixtures/ingest/README.md` says so.

**Live smoke test** (local database only): DHSC returned 20 items, ScienceDaily 40 and Europe PMC 40. NIHR returned 0 because all its items were over a year old. An editor searched Apple, added and published a real show, and its episodes were fetched.

**Still not tested against the live Anthropic API,** as in earlier phases (no key in this environment).

## Errors found and fixed

- **Europe PMC timed out** in the live test. The query is now limited to the last 60 days and the timeout is 30 seconds.
- **XML entities declared in a DOCTYPE were expanded** by the parser. DOCTYPEs are now stripped before parsing.
- **The integration test paused other sources and pruned all news** in the database it ran against. It now restores what it pauses and only prunes an item it created.
- **Duplicate references** appeared when two E2E workers set up the same fixtures. References now have a unique position per item, and the tests upsert.
- **Test-only:** a "not found" page inside a streamed boundary returns HTTP 200, so the tests check the heading instead; locators are scoped because earlier pages stay in the DOM; a save is confirmed in the database before navigating away.
- **Layout:** the news list is capped at 30 items, article and therapy text is left-aligned, and the card preview is smaller on mobile so the buttons stay in view.
