import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { resolveSiteUrl } from "@/lib/site-url";
import { configChecks, EXPECTED_MIGRATION, migrationCheck, overall } from "@/server/health/checks";

const base = {
  NEXT_PUBLIC_SUPABASE_URL: "https://abcd.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_xxxxxxxxxxxxxxxxxxxx",
  SUPABASE_SECRET_KEY: "sb_secret_yyyyyyyyyyyyyyyyyyyyyyyy",
  CRON_SECRET: "a-long-random-cron-secret",
  ANTHROPIC_API_KEY: "sk-test-key",
};
const byName = (checks: ReturnType<typeof configChecks>) => Object.fromEntries(checks.map((c) => [c.name, c]));

describe("EXPECTED_MIGRATION", () => {
  it("matches the newest migration file, so the health check catches a missed db push", () => {
    const latest = readdirSync("supabase/migrations")
      .filter((f) => f.endsWith(".sql"))
      .map((f) => f.split("_")[0])
      .sort()
      .at(-1);
    expect(EXPECTED_MIGRATION).toBe(latest);
  });
});

describe("resolveSiteUrl", () => {
  it("prefers an explicit URL and drops trailing slashes", () => {
    expect(resolveSiteUrl("https://myhealing.app/", "x-git-branch.vercel.app")).toBe("https://myhealing.app");
  });
  it("falls back to the Vercel branch URL, then the production URL", () => {
    expect(resolveSiteUrl(undefined, "app-git-main-team.vercel.app", "app.vercel.app")).toBe(
      "https://app-git-main-team.vercel.app",
    );
    expect(resolveSiteUrl("", "", "app.vercel.app")).toBe("https://app.vercel.app");
    expect(resolveSiteUrl()).toBeUndefined();
  });
});

describe("configChecks", () => {
  it("passes a complete preview configuration, warning only about optional extras", () => {
    const checks = byName(configChecks({ ...base, VERCEL_ENV: "preview" }, "https://app-git-x.vercel.app"));
    expect(checks.supabase.status).toBe("ok");
    expect(checks.cron_secret.status).toBe("ok");
    expect(checks.ai).toMatchObject({ status: "ok", detail: expect.stringContaining("claude-opus-5-5") });
    expect(checks.spotify.status).toBe("warn");
    expect(overall(Object.values(checks))).toBe("warn");
  });

  it("never reveals secret values", () => {
    const text = JSON.stringify(
      configChecks({ ...base, SPOTIFY_CLIENT_ID: "id-123", SPOTIFY_CLIENT_SECRET: "sp-secret" }, "https://a.b"),
    );
    for (const secret of [
      base.SUPABASE_SECRET_KEY,
      base.CRON_SECRET,
      base.ANTHROPIC_API_KEY,
      base.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      "sp-secret",
      "id-123",
    ]) {
      expect(text).not.toContain(secret);
    }
  });

  it("fails on dangerous or broken settings", () => {
    const c = byName(
      configChecks(
        {
          ...base,
          VERCEL_ENV: "production",
          NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
          CRON_SECRET: "short",
          AI_PROVIDER: "mock",
          SPOTIFY_CLIENT_ID: "only-one",
        },
        "http://myhealing.app",
      ),
    );
    expect(c.site_url.status).toBe("fail");
    expect(c.supabase.detail).toMatch(/local Supabase/);
    expect(c.cron_secret.status).toBe("fail");
    expect(c.ai.status).toBe("warn"); // mock is refused in production, so AI reports itself unconfigured
    expect(c.spotify.status).toBe("fail");
  });

  it("catches the publishable key pasted in place of the secret key", () => {
    const c = byName(
      configChecks({ ...base, SUPABASE_SECRET_KEY: base.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY }, "https://a.b"),
    );
    expect(c.supabase).toMatchObject({ status: "fail", detail: expect.stringMatching(/publishable/) });
  });

  it("warns when production still uses a vercel.app address", () => {
    const c = byName(configChecks({ ...base, VERCEL_ENV: "production" }, "https://myhealing.vercel.app"));
    expect(c.site_url.status).toBe("warn");
  });
});

describe("migrationCheck", () => {
  it("compares the database with the code", () => {
    expect(migrationCheck(EXPECTED_MIGRATION).status).toBe("ok");
    expect(migrationCheck("20261203000100")).toMatchObject({
      status: "fail",
      detail: expect.stringMatching(/db push/),
    });
    expect(migrationCheck("29990101000000").status).toBe("warn");
    expect(migrationCheck(null).status).toBe("fail");
  });
});
