import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// Local runs read Supabase keys from .env.local; CI exports them directly.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const PORT = Number(process.env.E2E_PORT ?? 3000);
const baseURL = `http://localhost:${PORT}`;

/**
 * End-to-end tests run against a production build (`npm run build` first) and
 * the local Supabase stack (`npx supabase start`).
 */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 3,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    timezoneId: "Europe/London",
    locale: "en-GB",
    trace: "off",
    // Optional: reuse a preinstalled Chromium instead of `npx playwright install`.
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH }
      : undefined,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `npm run start -- -p ${PORT}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    // E2E always uses the simulated AI provider: tests must never call (or pay for) a real model.
    // CRON_SECRET lets tests check the ingest route refuses bad tokens; the job itself is tested with fixtures.
    env: { AI_PROVIDER: "mock", AI_DAILY_LIMIT: "30", CRON_SECRET: "e2e-only-cron-secret-0123456789" },
  },
});
