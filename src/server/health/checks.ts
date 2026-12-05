import "server-only";
import { resolveAiConfig } from "@/server/ai/config";

/**
 * Deployment readiness checks. They report whether each setting is present
 * and sensible, never its value (apart from public ones such as the site URL
 * and the AI model name).
 */

/** The newest migration in supabase/migrations. A unit test keeps this in step. */
export const EXPECTED_MIGRATION = "20261208000000";

export type CheckStatus = "ok" | "warn" | "fail";
export type Check = { name: string; status: CheckStatus; detail: string };

type EnvLike = Record<string, string | undefined>;

const isLocal = (url: URL) => ["localhost", "127.0.0.1"].includes(url.hostname);

function parseUrl(raw: string | undefined) {
  try {
    return raw ? new URL(raw) : null;
  } catch {
    return null;
  }
}

export function configChecks(env: EnvLike, siteUrl: string): Check[] {
  const production = env.VERCEL_ENV === "production";
  const checks: Check[] = [];

  checks.push({
    name: "environment",
    status: "ok",
    detail: env.VERCEL_ENV ? `Vercel ${env.VERCEL_ENV}` : "Not on Vercel (local or other host)",
  });

  const site = parseUrl(siteUrl);
  checks.push(
    !site
      ? { name: "site_url", status: "fail", detail: "The site URL is missing or invalid." }
      : site.protocol !== "https:" && !isLocal(site)
        ? { name: "site_url", status: "fail", detail: `${site.origin} must use https.` }
        : production && site.hostname.endsWith(".vercel.app")
          ? {
              name: "site_url",
              status: "warn",
              detail: `${site.origin}: set NEXT_PUBLIC_SITE_URL to your own domain before launch.`,
            }
          : { name: "site_url", status: "ok", detail: site.origin },
  );

  const supabase = parseUrl(env.NEXT_PUBLIC_SUPABASE_URL);
  const publishable = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
  const secret = env.SUPABASE_SECRET_KEY ?? "";
  checks.push(
    !supabase
      ? { name: "supabase", status: "fail", detail: "NEXT_PUBLIC_SUPABASE_URL is missing or invalid." }
      : env.VERCEL_ENV && isLocal(supabase)
        ? { name: "supabase", status: "fail", detail: "A Vercel deployment is pointing at a local Supabase." }
        : publishable.length < 20 || secret.length < 20
          ? { name: "supabase", status: "fail", detail: "The publishable or secret key is missing." }
          : secret === publishable || secret.startsWith("sb_publishable_")
            ? { name: "supabase", status: "fail", detail: "SUPABASE_SECRET_KEY holds the publishable key." }
            : { name: "supabase", status: "ok", detail: `Project ${supabase.hostname}` },
  );

  const cron = env.CRON_SECRET ?? "";
  checks.push(
    cron.length >= 16
      ? { name: "cron_secret", status: "ok", detail: "Set" }
      : {
          name: "cron_secret",
          status: production ? "fail" : "warn",
          detail: cron
            ? "CRON_SECRET is shorter than 16 characters, so scheduled ingest refuses to run."
            : "CRON_SECRET is not set, so scheduled ingest refuses to run.",
        },
  );

  const ai = resolveAiConfig(env);
  checks.push(
    ai.status === "unconfigured"
      ? { name: "ai", status: "warn", detail: `${ai.reason} AI features say they are not switched on.` }
      : ai.provider === "mock"
        ? { name: "ai", status: "warn", detail: "Simulated replies (AI_PROVIDER=mock). Not for real members." }
        : { name: "ai", status: "ok", detail: `Anthropic, model ${ai.model}, ${ai.dailyLimit} requests a day` },
  );

  checks.push(
    env.VOYAGE_API_KEY
      ? { name: "embeddings", status: "ok", detail: "Voyage key set" }
      : { name: "embeddings", status: "warn", detail: "Optional: no VOYAGE_API_KEY, so no content grounding." },
  );

  const spotifyParts = [env.SPOTIFY_CLIENT_ID, env.SPOTIFY_CLIENT_SECRET].filter(Boolean).length;
  checks.push(
    spotifyParts === 2
      ? { name: "spotify", status: "ok", detail: "Client credentials set" }
      : spotifyParts === 1
        ? { name: "spotify", status: "fail", detail: "Only one of SPOTIFY_CLIENT_ID / SPOTIFY_CLIENT_SECRET is set." }
        : { name: "spotify", status: "warn", detail: "Optional: not set, so editors search Apple Podcasts only." },
  );

  return checks;
}

export function migrationCheck(applied: string | null, expected = EXPECTED_MIGRATION): Check {
  if (!applied)
    return { name: "migrations", status: "fail", detail: "No migrations recorded. Run `supabase db push`." };
  if (applied < expected) {
    return {
      name: "migrations",
      status: "fail",
      detail: `Database is at ${applied}, the code expects ${expected}. Run \`supabase db push\`.`,
    };
  }
  if (applied > expected) {
    return {
      name: "migrations",
      status: "warn",
      detail: `Database is at ${applied}, ahead of this deployment (${expected}). Deploy the latest code.`,
    };
  }
  return { name: "migrations", status: "ok", detail: applied };
}

export function overall(checks: Check[]): CheckStatus {
  if (checks.some((c) => c.status === "fail")) return "fail";
  return checks.some((c) => c.status === "warn") ? "warn" : "ok";
}
