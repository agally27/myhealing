# Phase 3: AI companion report

_Completed 2026-12-04 on branch `claude/myhealing-platform-spec-d5aslx`._

## What was implemented

The **AI Companion** area now has its own section navigation: Conversations · Reflections · Programmes.

| Area                     | Details                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Conversations**        | Streaming chat with a calm, non-clinical companion. Replies stream word by word from `POST /api/companion/chat` (newline-delimited JSON). Conversations are saved, listed, reopened (`/companion?c=<id>`) and can be deleted. If the member leaves mid-reply, the reply still finishes and is saved. Starter prompts help the first message.                                                                                                                                                                              |
| **"What it can see"**    | A panel beside the chat lists each data category as shared or not shared, links to Privacy & AI, and shows how many AI requests are left in the rolling 24 hours. Each reply says which categories it drew on ("Drew on your check-ins, journal excerpts").                                                                                                                                                                                                                                                               |
| **Safety**               | Messages that suggest risk (suicide, self-harm, abuse, harming others, medical emergencies) are flagged by a deliberately broad pattern check. The UK support panel (999, Samaritans, Shout, NHS 111) appears in the conversation and the model is told to prioritise safety. The system prompt forbids diagnosis, naming conditions, or medication advice, and asks for honesty about the limited evidence for natural therapies and supplements. Every screen notes that this is wellbeing support, not medical advice. |
| **Journal reflections**  | Needs journal permission. Reads up to 20 **non-private** entries from the last 14 days, each truncated, never the whole journal. Returns a structured reflection: a summary, up to 4 themes, up to 3 small suggestions, and a support flag that shows the support panel. Reflections are saved, listed and deletable.                                                                                                                                                                                                     |
| **Plan with companion**  | On Today's journey, "Plan with your companion" asks the model to choose from the rule-based engine's 12 best candidates. Its picks are validated with the engine's own rules (real candidates only, one per category, within the time budget). If the model is unavailable or returns nothing valid, the rule-based plan is used and the member is told. "Plan my day" still works with no AI at all.                                                                                                                     |
| **Programmes**           | 7, 14 or 30-day programmes generated from a focus the member types, using only published library activities (unknown activity names are dropped). A programme must cover every day exactly once or it's rejected. "Start today" schedules its activities onto the journey (source `programme`). "Stop and archive" removes the unfinished ones, and Delete removes everything. The detail page shows today's day and which days are done.                                                                                 |
| **Retrieval (optional)** | pgvector embeddings of published activities (Voyage AI `voyage-3.5`, 1024 dimensions), indexed by `npm run ai:embed`, which skips unchanged text and removes unpublished content. When `VOYAGE_API_KEY` is set, the most relevant passages are added to the chat context. Without it, the companion still sees the full published library list. Member data is never embedded.                                                                                                                                            |
| **Honest fallbacks**     | No API key means each AI area says it "isn't switched on yet". `AI_PROVIDER=mock` gives clearly labelled simulated replies with a "Test mode" banner, for development and E2E only, and is refused on Vercel production.                                                                                                                                                                                                                                                                                                  |
| **Data rights**          | The export is now format v3 and includes conversations, messages, the AI request log, reflections and programmes. Account deletion cascades to all of them.                                                                                                                                                                                                                                                                                                                                                               |

### How the model is called (`src/server/ai/`, server-only)

- **Model:** `claude-opus-5-5` by default (`AI_MODEL` overrides it). Adaptive thinking is always on, with `low` effort for chat, recommendations and reflections and `medium` for programmes.
- **Refusals:** server-side refusal fallbacks (`fallbacks: "default"`). A refusal is recorded as `refused` and shown as a kind message.
- **Structured output:** reflections, plans and programmes use Zod structured outputs (`messages.parse`), then the result is validated and clamped again on our side.
- **Prompt caching:** the stable system prompt and the library list are cached. Per-member context goes after them in `<member_context>` tags, marked as data, not instructions.
- **Request log and allowance:** every call first claims a slot through `claim_ai_request()`, which is atomic and serialised per member. It records the data categories used, the model, tokens and the outcome.

## Database changes

Migration: `supabase/migrations/20261203000300_ai_companion.sql`

- **Extension:** `vector` (in the `extensions` schema).
- **Tables:**
  - `ai_conversations`.
  - `ai_messages`: append-only (no update grant). A composite foreign key ties each message to its owner's conversation.
  - `ai_requests`: members can read their own rows only, and writes go through functions.
  - `ai_insights`.
  - `programmes`: an active programme must have a start date.
  - `programme_days`: may only reference **published** activities (restrictive policy).
  - `content_embeddings`: HNSW cosine index. Members can read only published content's embeddings; only the service role writes them.
- **Functions:**
  - `claim_ai_request(kind, scopes, limit)`: security definer, takes an advisory lock, checks a rolling 24-hour count and raises `ai_rate_limited`.
  - `complete_ai_request(...)`: a member can only complete their own request.
  - `match_content(embedding, count)`: security invoker, returns published content only.
- **Altered:** `journey_items.source` now allows `programme`, and a new `programme_id` column cascades on delete.

## Files

- **AI gateway:** `src/server/ai/`, with these files:
  - `config.ts`: pure env resolution.
  - `anthropic.ts` and `mock.ts`: the providers.
  - `provider.ts`, `prompts.ts`, `ledger.ts`, `run.ts`, `library.ts`, `embeddings.ts`, `errors.ts`, `types.ts`.
- **Companion feature:** `src/features/companion/`, with these files:
  - `context.ts`: pure context formatting and the journal query builder.
  - `safety.ts`, `history.ts`, `insights.ts`, `programmes.ts`, `schemas.ts`.
  - `actions.ts` and `programme-actions.ts`.
  - `server/`: `context.ts`, `service.ts`, `insights.ts`, `programmes.ts`.
  - `components/`.
- **Routes and pages:**
  - `src/app/api/companion/chat/route.ts`.
  - `src/app/(app)/companion/{layout,page}.tsx`, `reflections/page.tsx`, `programmes/page.tsx`, `programmes/[id]/page.tsx`.
- **Journey:**
  - `features/journey/engine.ts` now exports `rankActivities` and `planningBudget`.
  - New `features/journey/ai-plan.ts`.
  - The plan button has a `companion` mode.
- **Other:** `scripts/embed-content.mjs`, `.env.example`, README, and `playwright.config.ts`, which always runs E2E with the mock provider.

## Configuration needed (your side)

1. **Apply the migration** to each hosted project: `npx supabase db push`. It enables the `vector` extension.
2. **Anthropic API key:** set `ANTHROPIC_API_KEY` in Vercel as a server-only variable. Leave `AI_PROVIDER` unset or set it to `anthropic`. Optionally set `AI_DAILY_LIMIT`; it defaults to 30 requests per member per rolling 24 hours, shared by all AI features.
3. **Optional retrieval:** set `VOYAGE_API_KEY`, then run `npm run ai:embed` against each environment after publishing content, and again whenever content changes.
4. **Privacy notice:** add the AI companion to the privacy notice:
   - Anthropic acts as a processor. Only the categories the member enables are sent.
   - Conversations and reflections are stored until the member deletes them.
   - The request log records which categories were used.
   - If you use Voyage, it processes only published content and the member's current message.
   - Check Anthropic's data-retention terms for your account; for UK GDPR, ensure a DPA is in place.

## Tests run

| Suite                   | Result                                                                                                                                                                                                                       |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Typecheck, lint, format | Clean                                                                                                                                                                                                                        |
| Unit (Vitest)           | **71 passed**. 26 are new: config resolution, risk detection, context formatting and limits, journal query building, conversation history, AI plan validation, reflection clamping, and programme validation and scheduling. |
| Database (pgTAP)        | **99 passed**. 30 are new: owner-only access, append-only messages, published-only embeddings and programme activities, the rate limit and its atomic claim, and cross-member request completion blocked.                    |
| End-to-end (Playwright) | **46 passed** across desktop and mobile. There are 7 new companion tests (see below).                                                                                                                                        |
| Build                   | `next build` passes                                                                                                                                                                                                          |
| Visual check            | Companion, reflections, programmes and journey screens in light and dark, on desktop and mobile. No console errors, no horizontal overflow.                                                                                  |

The 7 new companion E2E tests cover:

- Streaming, persistence and deletion.
- Nothing shared without permission.
- Private journal entries never shared, while a non-private match is.
- The UK support panel on a risk message.
- The allowance being enforced, with the message given back to resend.
- Reflections needing permission.
- Programme create → start onto the journey → export → delete.
- Companion planning.

**Not yet tested against the live Anthropic API.** Every AI path is tested end to end with the simulated provider. The Anthropic provider's request shape typechecks against the installed SDK, but no live call has been made: no key was available in this session. Anthropic keys can't be stored as this environment's network secrets; one can only go in an environment variable, which commands in the session can read. Once a key is configured, a quick manual check is to send one chat message, ask for one reflection, and create one 7-day programme.

## Errors found and fixed

- **Typing lost after the first reply:** the conversation moved to a new URL segment, which remounted the thread. Conversations now use `?c=<id>` on one page, and the thread only resets when the member switches conversation.
- **Programme start failed:** the item position broke the `journey_items` 0–50 limit. Activities are now scheduled before the programme is marked active, and are removed if activation fails, so a failure can't leave an "active" programme with nothing planned.
- **Self-harm detection gap:** "hurting myself" wasn't caught. The pattern now covers hurting, harming, cutting, burning and starving oneself.
- **Lint:** an impure `Date.now()` in a client handler was replaced with a ref counter; unescaped apostrophes were fixed.
