import { createClient } from "@supabase/supabase-js";
import { expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import type { Database } from "../../src/types/database";

// Read from .env.local (loaded in playwright.config.ts) or the CI environment.
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SECRET_KEY = process.env.SUPABASE_SECRET_KEY ?? "";

if (!SECRET_KEY) throw new Error("SUPABASE_SECRET_KEY is not set — copy the local keys into .env.local.");
if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(SUPABASE_URL)) {
  throw new Error("E2E tests must run against a local Supabase instance.");
}

export const admin = createClient<Database>(SUPABASE_URL, SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

export const PASSWORD = "gentle-river-42";

export function uniqueEmail(prefix = "member") {
  return `${prefix}-${randomUUID().slice(0, 8)}@e2e.myhealing.test`;
}

/** Create a confirmed member directly (fast path for tests that don't cover sign-up). */
export async function createMember({ name = "Test Member", onboarded = true } = {}) {
  const email = uniqueEmail();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { display_name: name },
  });
  if (error || !data.user) throw error ?? new Error("createUser failed");
  if (onboarded) {
    const { error: e } = await admin
      .from("profiles")
      .update({ onboarding_completed_at: new Date().toISOString() })
      .eq("id", data.user.id);
    if (e) throw e;
  }
  return { id: data.user.id, email, name };
}

export async function signIn(page: Page, email: string, password = PASSWORD) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/home$/);
}
