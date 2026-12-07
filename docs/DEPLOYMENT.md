# Deployment runbook

How to put myhealing on Supabase and Vercel, step by step. **Start with a private dev/preview setup.** Real members should wait until the Phase 8 release checklist (privacy notice, DPIA, email provider) is signed off, because journals, moods and sleep are UK GDPR health data.

Secrets go into the Supabase and Vercel dashboards only. Never paste them into chat, issues or commits.

## Overview

| Environment | Supabase project            | Vercel environment                                    | Who uses it                 |
| ----------- | --------------------------- | ----------------------------------------------------- | --------------------------- |
| Local       | `npm run db:start` (Docker) | `npm run dev`                                         | Developers                  |
| Dev/preview | `myhealing-dev` (London)    | **Preview** (every pushed branch, password-protected) | You and test accounts       |
| Production  | `myhealing-prod` (London)   | **Production** (your domain)                          | Members, after Phase 8 only |

## 1. Supabase project (do this once per environment)

1. Create a project at supabase.com. Choose the **London (`eu-west-2`)** region and save the database password in your password manager.
2. **Apply the migrations** with the GitHub Action (no local tools needed):
   1. Create a personal access token at supabase.com → **Account → Access Tokens**.
   2. In GitHub, open the repository's **Settings → Secrets and variables → Actions** and add three repository secrets:
      - `SUPABASE_ACCESS_TOKEN`: the token;
      - `SUPABASE_DEV_PROJECT_REF`: the project ref (Project Settings → General, also the `<ref>` in `https://<ref>.supabase.co`);
      - `SUPABASE_DEV_DB_PASSWORD`: the database password from step 1.
        (For production later, add `SUPABASE_PROD_PROJECT_REF` and `SUPABASE_PROD_DB_PASSWORD`.)
   3. Go to **Actions → Database migrations → Run workflow**, choose `dev`, and leave **Apply** unticked. This dry run lists the migrations it would apply and proves the secrets work.
   4. Run it again with **Apply** ticked. The last step prints the migration history; every migration should show in the Remote column.

   This creates every table, policy, storage bucket and extension (including `pgvector`). It does **not** load `seed.sql`; hosted projects start with no content. Applying to `prod` also needs "apply to production" typed in the confirm box.

   If you do have a terminal with this repository (your computer, or a GitHub Codespace), the same thing is:

   ```bash
   npx supabase login
   npx supabase db push --remote=<project-ref> --dry-run   # then again without --dry-run
   ```

   The CLI (v3) pushes to the **local** database unless `--remote` is given.

3. **Authentication → Sign In / Providers → Email:** keep email sign-up on, and turn **Confirm email** on.
4. **Authentication → Policies (passwords):** minimum length **10**, requiring **letters and digits** (matches `supabase/config.jsonc`).
5. **Authentication → URL Configuration:**
   - **Site URL:** your production address (for dev, the Vercel preview branch URL; see step 3 below).
   - **Redirect URLs:** add
     - `https://<your-domain>/auth/callback` (production)
     - `https://*-<your-vercel-team>.vercel.app/auth/callback` (all previews; Supabase accepts this wildcard)
     - `http://localhost:3000/auth/callback` (dev project only, if you run the app locally against it)
6. **Email:** Supabase's built-in mailer sends only a few emails an hour, which is enough for a couple of test sign-ups. Before anyone else signs up, set **Authentication → Emails → SMTP** to a provider such as Resend (from an address on your own domain). To make test accounts without emails, use **Authentication → Users → Add user** with "Auto confirm".
7. **Keys** (Project Settings → API Keys): note the project URL, the **publishable** key (`sb_publishable_…`) and a **secret** key (`sb_secret_…`). The secret key bypasses Row Level Security: it only ever goes into Vercel as a server variable.

## 2. Vercel project

1. At vercel.com, **Add New → Project** and import `agally27/myhealing`. The framework is detected as Next.js; keep the default build command (`next build`) and Node 22 or newer.
2. **Production branch:** the repository currently has only one branch, `claude/myhealing-platform-spec-d5aslx`, so Vercel will treat it as production. Under **Settings → Environments → Production → Branch Tracking**, set the production branch to `main` (it doesn't exist yet, which is the point). Pushes to the working branch then create **Preview** deployments, and nothing is in production until you deliberately create `main` after Phase 8.
3. **Settings → Deployment Protection:** keep **Vercel Authentication** on for previews (the default). Only people signed into your Vercel team can open them.
4. Note the **branch URL** of the preview (for example `myhealing-git-claude-myhealing-platform-spec-<hash>-<team>.vercel.app`). It stays the same for every push to that branch. Use it as the Supabase **Site URL** for the dev project.

## 3. Environment variables (Vercel → Settings → Environment Variables)

Add each one for the environment(s) shown. Values marked **secret** must never be prefixed with `NEXT_PUBLIC_`.

| Variable                               | Preview              | Production         | Notes                                                                                                                        |
| -------------------------------------- | -------------------- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | dev project          | prod project       | `https://<ref>.supabase.co`                                                                                                  |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | dev project          | prod project       | Safe for the browser                                                                                                         |
| `SUPABASE_SECRET_KEY`                  | dev project          | prod project       | **Secret.** Bypasses RLS                                                                                                     |
| `NEXT_PUBLIC_SITE_URL`                 | _leave unset_        | `https://<domain>` | Previews automatically use their branch URL (from Vercel's system variables), so sign-in links return to the same preview    |
| `CRON_SECRET`                          | any 32+ random chars | different value    | **Secret.** Generate with `openssl rand -hex 32`. Vercel sends it to the daily news job, and it unlocks the readiness report |
| `ANTHROPIC_API_KEY`                    | optional             | when ready         | **Secret.** Without it, AI features say they're not switched on                                                              |
| `AI_PROVIDER`                          | `anthropic`          | `anthropic`        | `mock` gives labelled simulated replies; it is refused on production                                                         |
| `AI_DAILY_LIMIT`                       | optional             | optional           | Default 30 requests per member per rolling day                                                                               |
| `VOYAGE_API_KEY`                       | optional             | optional           | **Secret.** Grounds companion answers in published content; then run `npm run ai:embed` against that project                 |
| `SPOTIFY_CLIENT_ID` / `_SECRET`        | optional             | optional           | **Secret.** Adds Spotify to the editors' podcast search                                                                      |

Leave **"Automatically expose System Environment Variables"** switched on (the default); the preview site URL depends on it.

After changing variables, **redeploy** (Deployments → ⋯ → Redeploy): `NEXT_PUBLIC_*` values are built into the app.

## 4. Check the deployment

1. **Health check.** Anyone can open `/api/health`; it returns `{"status":"ok"}` when the database is reachable and up to date. For the full readiness report, run from your computer:
   ```bash
   curl -s -H "Authorization: Bearer $CRON_SECRET" https://<preview-or-domain>/api/health
   ```
   Preview deployments are protected, so add a [protection bypass](https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/protection-bypass-automation) header, or sign in as an admin and open **Admin → System**, which shows the same report.
   The report lists each check as `ok`, `warn` or `fail`, and never shows secret values:
   - `site_url`, `supabase`: addresses and keys present and consistent (it catches the publishable key pasted in place of the secret key, and a deployment pointing at a local database);
   - `cron_secret`, `ai`, `embeddings`, `spotify`: configured or not;
   - `migrations`: the database's latest migration matches the code. `fail` means apply the migrations (Actions → Database migrations).
2. **Sign up** with a test account, confirm the email, complete onboarding and do a check-in.
3. **AI live test** (once `ANTHROPIC_API_KEY` is set): grant the companion access to mood only, send one message, and check that a row appears in `ai_requests` with status `completed`.
4. **Share card:** make a card from an affirmation to confirm the font is bundled.
5. **News:** the daily job only runs on **Production** deployments (05:17 UTC). On a preview, you can trigger it with the same `curl` as above against `/api/cron/ingest`, after approving a source (`news_sources.enabled = true`).

## 5. Roles and content

- Grant the **first admin** with SQL in the Supabase SQL editor:
  ```sql
  insert into public.user_roles (user_id, role) values ('<user uuid>', 'admin');
  ```
  Find the uuid under Authentication → Users. After that, manage editors and admins under **Admin → Members**.
- Hosted projects start empty, and every page says so honestly. Editors add, review and publish content in the admin portal at `/admin`.
- Supabase's Free plan caps uploads at 50 MB (the `studio-audio` bucket allows 100 MB). Check Storage → Settings, or keep recordings under 50 MB.
- Never run `npm run db:dev-publish` against a hosted project; it refuses non-local URLs anyway.

## 6. Shipping a change that includes a migration

1. Test locally: `npm run db:reset && npm run test:db`.
2. Apply to the **dev** project (Actions → Database migrations → `dev`, Apply ticked), then push the code and check the preview (`/api/health` → `migrations: ok`).
3. Only then: apply to **production** (`prod`, Apply ticked, confirmation typed), then merge/deploy the code.

Migrations are additive and run in order; the health check reports `fail` if the code is ahead of the database and `warn` if the database is ahead of the code.

## 7. Plans and limits

- **Vercel Hobby** is free but for non-commercial use, and allows one cron run a day (which is what we use). A business launch needs **Pro**.
- **Supabase Free** projects pause after a week without activity and have smaller limits; production should be on **Pro** (daily backups, no pausing).
