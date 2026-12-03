import { expect, test } from "@playwright/test";
import { admin, createMember, signIn } from "./helpers";

test("data export is private to the signed-in member", async ({ page, request }) => {
  // Signed-out API access is refused
  const anon = await request.get("/api/account/export", { maxRedirects: 0 });
  expect(anon.status()).toBe(401);

  const alice = await createMember({ name: "Alice" });
  const bob = await createMember({ name: "Bob" });
  await admin.from("daily_checkins").insert({
    user_id: alice.id,
    checkin_date: "2026-11-30",
    mood: 2,
    energy: 2,
    stress: 4,
    note: "alice-private-note",
  });

  await signIn(page, bob.email);
  const res = await page.request.get("/api/account/export");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-disposition"]).toContain("attachment");
  expect(res.headers()["cache-control"]).toBe("no-store");
  const body = await res.json();
  expect(body.account.id).toBe(bob.id);
  expect(body.profile.display_name).toBe("Bob");
  expect(body.dailyCheckins).toEqual([]);
  expect(JSON.stringify(body)).not.toContain("alice-private-note");
  expect(JSON.stringify(body)).not.toContain(alice.id);
});

test("member can permanently delete their account", async ({ page }) => {
  const member = await createMember({ name: "Leaving" });
  await admin.from("wellness_goals").insert({ user_id: member.id, title: "Rest more", category: "sleep" });
  await signIn(page, member.email);

  await page.goto("/profile/privacy");
  await page.getByRole("button", { name: "Delete my account" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Delete permanently" }).click();
  await expect(dialog.getByText("to confirm")).toBeVisible();
  await dialog.getByLabel(/Type “delete my account” to confirm/).fill("delete my account");
  await dialog.getByRole("button", { name: "Delete permanently" }).click();

  await expect(page).toHaveURL(/\/\?account=deleted$/);
  await expect(page.getByText("permanently deleted")).toBeVisible();

  const { data: user } = await admin.auth.admin.getUserById(member.id);
  expect(user.user).toBeNull();
  const remaining = await Promise.all([
    admin.from("profiles").select("*", { count: "exact", head: true }).eq("id", member.id),
    admin.from("user_preferences").select("*", { count: "exact", head: true }).eq("user_id", member.id),
    admin.from("ai_permissions").select("*", { count: "exact", head: true }).eq("user_id", member.id),
  ]);
  expect(remaining.map((r) => r.count)).toEqual([0, 0, 0]);
  const { count: goals } = await admin
    .from("wellness_goals")
    .select("*", { count: "exact", head: true })
    .eq("user_id", member.id);
  expect(goals).toBe(0);
  const { count: audits } = await admin
    .from("audit_log")
    .select("*", { count: "exact", head: true })
    .eq("actor_id", member.id)
    .eq("action", "account.deleted");
  expect(audits).toBe(1);

  // Old session no longer grants access
  await page.goto("/home");
  await expect(page).toHaveURL(/\/sign-in/);
});

test("AI permissions can be changed and are recorded", async ({ page }) => {
  const member = await createMember();
  await signIn(page, member.email);
  await page.goto("/profile/privacy");
  await page.getByText("Journal entries").click();
  await page.getByText("Wellness goals").click();
  await page.getByRole("button", { name: "Save AI permissions" }).click();
  await expect(page.getByText("Your AI permissions are saved.")).toBeVisible();
  const { data } = await admin.from("ai_permissions").select("*").eq("user_id", member.id).single();
  expect(data).toMatchObject({ allow_journal: true, allow_goals: true, allow_mood: false });
});
