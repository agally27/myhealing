import { expect, test } from "@playwright/test";

const CRON_SECRET = "e2e-only-cron-secret-0123456789"; // matches playwright.config.ts

test("the public health check says only whether the service is up", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.status()).toBe(200);
  expect(await res.json()).toEqual({ status: "ok" });

  const wrong = await request.get("/api/health", { headers: { authorization: "Bearer not-the-secret" } });
  expect(await wrong.json()).toEqual({ status: "ok" });
});

test("the readiness report needs the cron secret and never shows secret values", async ({ request }) => {
  const res = await request.get("/api/health", { headers: { authorization: `Bearer ${CRON_SECRET}` } });
  expect(res.status()).toBe(200);
  const body = await res.text();
  const report = JSON.parse(body) as { status: string; checks: { name: string; status: string }[] };
  const status = Object.fromEntries(report.checks.map((c) => [c.name, c.status]));
  expect(status).toMatchObject({ site_url: "ok", supabase: "ok", cron_secret: "ok", migrations: "ok" });
  expect(body).not.toContain(CRON_SECRET);
  expect(body).not.toMatch(/sb_secret_|eyJhbGci/);
});
