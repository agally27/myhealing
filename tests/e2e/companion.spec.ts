import { expect, test } from "@playwright/test";
import { admin, createMember, signIn } from "./helpers";

// The E2E server runs with AI_PROVIDER=mock (see playwright.config.ts): replies are simulated.

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" });

async function grant(userId: string, scopes: Partial<Record<"allow_mood" | "allow_journal" | "allow_sleep", boolean>>) {
  const { error } = await admin.from("ai_permissions").update(scopes).eq("user_id", userId);
  if (error) throw error;
}

async function lastRequestScopes(userId: string) {
  const { data, error } = await admin
    .from("ai_requests")
    .select("context_scopes, status")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();
  if (error) throw error;
  return data;
}

async function send(page: import("@playwright/test").Page, text: string) {
  await page.getByLabel("Message the companion").fill(text);
  await page.getByRole("button", { name: "Send message" }).click();
}

test("chat streams a reply, uses only shared data, persists and can be deleted", async ({ page }) => {
  const member = await createMember();
  await grant(member.id, { allow_mood: true });
  await admin
    .from("daily_checkins")
    .insert({ user_id: member.id, checkin_date: today(), mood: 2, energy: 2, stress: 4 });
  await signIn(page, member.email);

  await page.goto("/companion");
  await expect(page.getByText("Test mode:")).toBeVisible();
  const panel = page.getByRole("region", { name: "What your companion can see" });
  await expect(panel.getByText("Mood, energy & stress check-ins (last 14 days) — shared")).toBeAttached();
  await expect(panel.getByText("Sleep records (last 14 nights) — not shared")).toBeAttached();

  await send(page, "I'm feeling flat this week");
  const log = page.getByRole("log", { name: "Conversation" });
  await expect(log.getByText("[Simulated reply — test mode]")).toBeVisible();
  await expect(log.getByText("I can see the information you chose to share.")).toBeVisible();
  await expect(log.getByText("Drew on your check-ins")).toBeVisible();
  await expect(page).toHaveURL(/\/companion\?c=[0-9a-f-]{36}$/);
  expect(await lastRequestScopes(member.id)).toEqual({ context_scopes: ["mood"], status: "completed" });

  // Persisted: survives a reload and appears in the conversation list.
  await page.reload();
  await expect(page.getByRole("log").getByText("I'm feeling flat this week", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Your conversations" }).getByText("I'm feeling flat this week"),
  ).toBeVisible();

  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete conversation" }).click();
  await expect(page).toHaveURL(/\/companion$/);
  await expect(page.getByText("Your conversations will appear here.")).toBeVisible();
});

test("nothing is shared without permission, and private journal entries are never shared", async ({ page }) => {
  const member = await createMember();
  await admin.from("journal_entries").insert({
    user_id: member.id,
    entry_date: today(),
    body: "A long walk by the river helped me breathe.",
    is_private: true,
  });
  await signIn(page, member.email);
  await page.goto("/companion");

  await send(page, "Tell me about walking by the river");
  await expect(page.getByRole("log").getByText("You haven't shared any data with me.")).toBeVisible();
  await expect(page.getByText(/Drew on your/)).toHaveCount(0);
  expect((await lastRequestScopes(member.id)).context_scopes).toEqual([]);

  // Journal permission on, but the only matching entry is private.
  await grant(member.id, { allow_journal: true });
  await send(page, "More about the river walk");
  await expect(page.getByRole("log").getByText("[Simulated reply — test mode]")).toHaveCount(2);
  expect((await lastRequestScopes(member.id)).context_scopes).toEqual([]);

  // A non-private matching entry is shared as an excerpt.
  await admin.from("journal_entries").update({ is_private: false }).eq("user_id", member.id);
  await send(page, "And the river again");
  await expect(page.getByRole("log").getByText("Drew on your journal excerpts")).toBeVisible();
  expect((await lastRequestScopes(member.id)).context_scopes).toEqual(["journal"]);
});

test("a message suggesting risk shows UK support options", async ({ page }) => {
  const member = await createMember();
  await signIn(page, member.email);
  await page.goto("/companion");
  await send(page, "Some days I don't want to be alive");
  const support = page.getByRole("complementary", { name: "Support if you're struggling" });
  await expect(support).toBeVisible();
  await expect(support.getByText("Samaritans")).toBeVisible();
  const { data } = await admin.from("ai_messages").select("flagged_support").eq("user_id", member.id);
  expect(data?.every((m) => m.flagged_support)).toBe(true);
});

test("the daily AI allowance is enforced", async ({ page }) => {
  const member = await createMember();
  const rows = Array.from({ length: 30 }, () => ({ user_id: member.id, kind: "chat", status: "completed" }));
  const { error } = await admin.from("ai_requests").insert(rows);
  if (error) throw error;
  await signIn(page, member.email);
  await page.goto("/companion");
  await expect(page.getByText("0 of 30 AI requests left in the last 24 hours.")).toBeVisible();

  await send(page, "Hello there");
  await expect(page.getByText(/reached today's AI allowance/)).toBeVisible();
  await expect(page.getByLabel("Message the companion")).toHaveValue("Hello there");
  const { count } = await admin
    .from("ai_conversations")
    .select("id", { count: "exact", head: true })
    .eq("user_id", member.id);
  expect(count).toBe(0);
});

test.describe("companion features", () => {
  test.beforeAll(async () => {
    const { error } = await admin.from("activities").upsert(
      {
        slug: "e2e-companion-breath",
        title: "E2E companion breathing",
        summary: "Breathe slowly.",
        instructions: "Step one.",
        category: "breathing",
        duration_minutes: 3,
        status: "published",
        published_at: new Date().toISOString(),
      },
      { onConflict: "slug" },
    );
    if (error) throw error;
  });

  test("journal reflections need permission and never use private entries", async ({ page }) => {
    const member = await createMember();
    await admin.from("journal_entries").insert([
      { user_id: member.id, entry_date: today(), body: "Shared one", is_private: false },
      { user_id: member.id, entry_date: today(), body: "Shared two", is_private: false },
      { user_id: member.id, entry_date: today(), body: "Secret", is_private: true },
    ]);
    await signIn(page, member.email);

    await page.goto("/companion/reflections");
    await expect(page.getByText("Your journal stays private")).toBeVisible();

    await grant(member.id, { allow_journal: true });
    await page.reload();
    await page.getByRole("button", { name: "Reflect on my last two weeks" }).click();
    await expect(page.getByText("Based on 2 entries", { exact: true })).toBeVisible();
    await expect(page.getByText("Test mode", { exact: true })).toBeVisible();
    expect(await lastRequestScopes(member.id)).toEqual({ context_scopes: ["journal"], status: "completed" });

    await page.getByRole("button", { name: "Delete" }).click();
    await expect(page.getByText("No reflections yet")).toBeVisible();
  });

  test("a programme can be created, started onto the journey and deleted", async ({ page }) => {
    const member = await createMember();
    await signIn(page, member.email);
    await page.goto("/companion/programmes");
    await page.getByLabel("What would you like to focus on?").fill("Calmer evenings");
    await page.getByLabel("7 days").check();
    await page.getByRole("button", { name: "Create programme" }).click();

    await expect(page).toHaveURL(/\/companion\/programmes\/[0-9a-f-]{36}$/);
    await expect(page.getByRole("heading", { name: "[Simulated] Calmer evenings" })).toBeVisible();
    await expect(page.getByText(/^Day \d: Simulated day/)).toHaveCount(7);

    await page.getByRole("button", { name: "Start today" }).click();
    await expect(page.getByText("Programme started.")).toBeVisible();
    await expect(page.locator('[aria-current="date"]')).toContainText("Day 1");
    const { data: items } = await admin.from("journey_items").select("source").eq("user_id", member.id);
    expect(items?.length).toBe(7);
    expect(items?.every((i) => i.source === "programme")).toBe(true);

    const exported = await (await page.request.get("/api/account/export")).json();
    expect(exported.version).toBe(4);
    expect(exported.programmes.days).toHaveLength(7);
    expect(exported.aiCompanion.requestLog).toHaveLength(1);

    await page.getByRole("button", { name: "Delete" }).click();
    await page.getByRole("button", { name: "Delete programme" }).click();
    await expect(page).toHaveURL(/\/companion\/programmes$/);
    await expect(page.getByText("No programmes yet")).toBeVisible();
    const { count } = await admin
      .from("journey_items")
      .select("id", { count: "exact", head: true })
      .eq("user_id", member.id);
    expect(count).toBe(0);
  });

  test("the companion can plan today, recorded against the allowance", async ({ page }) => {
    const member = await createMember();
    await admin.from("user_preferences").update({ daily_minutes: 30 }).eq("user_id", member.id);
    await signIn(page, member.email);
    await page.goto("/journey");
    await page.getByRole("button", { name: "Plan with your companion" }).click();
    await expect(page.getByText("Your companion has planned today for you.")).toBeVisible();
    await expect(page.getByText("Simulated pick (test mode)").first()).toBeVisible();
    expect(await lastRequestScopes(member.id)).toEqual({ context_scopes: [], status: "completed" });
  });
});
