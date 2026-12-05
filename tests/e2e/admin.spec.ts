import { expect, test, type Page } from "@playwright/test";
import { admin, createMember, signIn } from "./helpers";

// Phase 7 exit criterion: ordinary members are denied every admin route.
// Database-level denial (RLS and the admin functions) is covered by pgTAP.

const NOT_FOUND = "This path doesn't lead anywhere";

async function staff(page: Page, role: "editor" | "admin" | null) {
  const m = await createMember({ name: role ? `E2E ${role}` : "E2E member" });
  if (role) {
    const { error } = await admin.from("user_roles").insert({ user_id: m.id, role });
    if (error) throw error;
  }
  await signIn(page, m.email);
  return m;
}

const tag = () => Math.random().toString(36).slice(2, 8);

const adminPaths = [
  "/admin",
  "/admin/content/articles",
  "/admin/content/articles/new",
  "/admin/content/challenges/00000000-0000-0000-0000-000000000000",
  "/admin/news",
  "/admin/users",
  "/admin/system",
];

test("ordinary members can't reach any admin page", async ({ page }) => {
  await staff(page, null);
  for (const path of adminPaths) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: NOT_FOUND }), path).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Admin sections" })).toHaveCount(0);
  }
  await page.goto("/profile");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "Editor tools" })).toHaveCount(0);
});

test("signed-out visitors are sent to sign in", async ({ page }) => {
  await page.goto("/admin/users");
  await expect(page).toHaveURL(/\/sign-in/);
});

test("editors manage content but not members or system settings", async ({ page }) => {
  await staff(page, "editor");
  await page.goto("/profile");
  await page.getByRole("link", { name: "Editor tools" }).click();
  await expect(page.getByRole("heading", { name: "Content", level: 1 })).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Admin sections" });
  await expect(nav.getByRole("link", { name: "News review" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Members" })).toHaveCount(0);
  for (const path of ["/admin/users", "/admin/system"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: NOT_FOUND }), path).toBeVisible();
  }
});

test("an editor builds a challenge, can't publish it incomplete, then publishes and archives it", async ({ page }) => {
  await staff(page, "editor");
  const slug = `e2e-challenge-${tag()}`;
  await page.goto("/admin/content/challenges");
  await page.getByRole("link", { name: "New challenge" }).click();
  const form = page.getByRole("form", { name: "New challenge" });
  await form.getByLabel("Slug (web address)").fill(slug);
  await form.getByLabel("Title").fill("E2E three small steps");
  await form.getByLabel("Summary").fill("A short test challenge.");
  await form.getByLabel("Description").fill("Three days.\n\nOne small step each day.");
  await form.getByLabel("Theme").selectOption("mindfulness");
  await form.getByLabel("Number of days").fill("3");
  await form.getByRole("button", { name: "Create challenge" }).click();
  await expect(page).toHaveURL(/\/admin\/content\/challenges\/[0-9a-f-]{36}$/);
  await expect(page.getByTestId("item-status")).toHaveText("Draft");

  await page.getByRole("button", { name: "Publish" }).click();
  await expect(
    page.getByText("A challenge needs a prompt for each of its 3 days before it can be published"),
  ).toBeVisible();

  const days = page.getByRole("form", { name: "Days" });
  await expect(days.getByText("This challenge is 3 days long and has 0 days.")).toBeVisible();
  for (let i = 1; i <= 3; i++) {
    await days.getByRole("button", { name: "Add day" }).click();
    const row = days.getByRole("listitem", { name: `Day ${i}` });
    await row.getByLabel("Title").fill(`E2E step ${i}`);
    await row.getByLabel("Prompt").fill(`Do small thing number ${i}.`);
  }
  await days.getByRole("button", { name: "Save days" }).click();
  await expect(days.getByText("Saved.")).toBeVisible();

  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByTestId("item-status")).toHaveText("Published");
  await expect(page.getByRole("button", { name: "Delete" })).toHaveCount(0);
  await page.getByRole("link", { name: /View as a member/ }).click();
  await expect(page.getByRole("heading", { name: "E2E three small steps", level: 1 })).toBeVisible();
  await expect(page.getByRole("listitem", { name: /^Day 2: E2E step 2/ })).toBeVisible();

  await page.goBack();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Archive" }).click();
  await expect(page.getByTestId("item-status")).toHaveText("Archived");
  await expect(page.getByText("This has been published before, so it can be archived but not deleted.")).toBeVisible();
  await page.goto(`/explore/challenges/${slug}`);
  await expect(page.getByRole("heading", { name: NOT_FOUND })).toBeVisible();

  const { data } = await admin.from("audit_log").select("action").eq("entity", "challenges").order("created_at");
  expect(data!.map((a) => a.action)).toEqual(
    expect.arrayContaining(["admin.content_created", "admin.content_published", "admin.content_archived"]),
  );
});

test("an article needs references and a reviewer before it can be published", async ({ page }) => {
  await staff(page, "editor");
  const slug = `e2e-article-${tag()}`;
  await page.goto("/admin/content/articles/new");
  const form = page.getByRole("form", { name: "New article" });
  await form.getByLabel("Slug (web address)").fill(slug);
  await form.getByLabel("Title").fill("E2E: what helps with sleep");
  await form.getByLabel("Summary").fill("A test article.");
  await form.getByLabel("Body").fill("## Routine\n\nKeep regular hours.\n\n- Dim the lights\n- Put screens away");
  await form.getByLabel("Topic").selectOption("sleep");
  await form.getByLabel("Evidence level (optional)").selectOption("moderate");
  await form.getByRole("button", { name: "Create article" }).click();
  await expect(page).toHaveURL(/\/admin\/content\/articles\/[0-9a-f-]{36}$/);

  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("Add at least one reference before publishing.")).toBeVisible();

  const refs = page.getByRole("form", { name: "References" });
  await refs.getByRole("button", { name: "Add reference" }).click();
  await refs.getByLabel("Citation").fill("NHS. How to get to sleep. 2026.");
  await refs.getByLabel(/Link/).fill("http://insecure.example.org");
  await refs.getByRole("button", { name: "Save references" }).click();
  await expect(refs.getByText("Links must start with https://")).toBeVisible();
  await refs.getByLabel(/Link/).fill("https://www.nhs.uk/every-mind-matters/mental-health-issues/sleep/");
  await refs.getByRole("button", { name: "Save references" }).click();
  await expect(refs.getByText("Saved.")).toBeVisible();

  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("Add who reviewed it and when before publishing.")).toBeVisible();

  const details = page.getByRole("form", { name: "Edit article" });
  await details.getByLabel("Reviewed by (optional)").fill("Dr E2E Reviewer, GP");
  await details.getByLabel("Review date (optional)").fill("2026-12-01");
  await details.getByRole("button", { name: "Save changes" }).click();
  await expect(details.getByText("Saved.")).toBeVisible();
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByTestId("item-status")).toHaveText("Published");

  await page.goto(`/explore/library/${slug}`);
  await expect(page.getByRole("heading", { name: "E2E: what helps with sleep", level: 1 })).toBeVisible();
  await expect(page.getByText("NHS. How to get to sleep. 2026.")).toBeVisible();
  await expect(page.getByText(/Dr E2E Reviewer, GP/)).toBeVisible();
});

test("recipe rules are explained in plain English", async ({ page }) => {
  await staff(page, "editor");
  await page.goto("/admin/content/recipes/new");
  const form = page.getByRole("form", { name: "New recipe" });
  await form.getByLabel("Slug (web address)").fill(`e2e-recipe-${tag()}`);
  await form.getByLabel("Title").fill("E2E vegan porridge");
  await form.getByLabel("Summary").fill("Test.");
  await form.getByLabel("Method").fill("Cook the oats.");
  await form.getByText("Breakfast", { exact: true }).click();
  await form.getByText("Vegan", { exact: true }).click();
  await form.getByRole("button", { name: "Create recipe" }).click();
  await expect(page).toHaveURL(/\/admin\/content\/recipes\/[0-9a-f-]{36}$/);

  const ingredients = page.getByRole("form", { name: "Ingredients" });
  await ingredients.getByRole("button", { name: "Add ingredient" }).click();
  const row = ingredients.getByRole("listitem", { name: "Ingredient 1" });
  await row.getByLabel("Name").fill("milk");
  await row.getByLabel("Quantity").fill("200");
  await row.getByLabel("Unit").selectOption("ml");
  await row.getByLabel("Milk").check();
  await ingredients.getByRole("button", { name: "Save ingredients" }).click();
  await expect(
    ingredients.getByText("A vegan recipe can’t contain milk, eggs, fish, crustaceans or molluscs."),
  ).toBeVisible();

  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("Tick “Allergens reviewed” before publishing.")).toBeVisible();
});

test("an editor uploads a recording to private storage", async ({ page }) => {
  await staff(page, "editor");
  const slug = `e2e-audio-${tag()}`;
  await page.goto("/admin/content/audio/new");
  const form = page.getByRole("form", { name: "New recording" });
  // Breathing tracks aren't listed on any studio page, so this doesn't affect other tests.
  await form.getByLabel("Studio").selectOption("breathing");
  await form
    .getByLabel("Audio file")
    .setInputFiles({ name: "Calm tone.wav", mimeType: "audio/wav", buffer: silentWav(2) });
  await expect(form.getByText("Uploaded. Save to keep it.")).toBeVisible();
  await expect(form.getByTestId("audio-file")).toContainText(/breathing\/calm-tone-[0-9a-f]{8}\.wav · 0:02/);
  await form.getByLabel("Slug (web address)").fill(slug);
  await form.getByLabel("Title").fill("E2E calm tone");
  await form.getByLabel("Description").fill("Two seconds of silence for testing.");
  await form.getByLabel("Credit (optional)").fill("myhealing test suite");
  await form.getByRole("button", { name: "Create recording" }).click();
  await expect(page).toHaveURL(/\/admin\/content\/audio\/[0-9a-f-]{36}$/);

  const { data: track } = await admin
    .from("audio_tracks")
    .select("storage_path, mime_type, duration_seconds, status")
    .eq("slug", slug)
    .single();
  expect(track).toMatchObject({ mime_type: "audio/wav", duration_seconds: 2, status: "draft" });
  const { data: file, error } = await admin.storage.from("studio-audio").download(track!.storage_path);
  expect(error).toBeNull();
  expect(file!.size).toBe(silentWav(2).length);

  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/admin\/content\/audio$/);
  const { data: gone } = await admin.storage
    .from("studio-audio")
    .list("breathing", { search: track!.storage_path.split("/")[1] });
  expect(gone).toEqual([]);
});

test("draft news items can be reviewed and published", async ({ page }) => {
  await staff(page, "editor");
  const t = tag();
  const { data: source, error } = await admin
    .from("news_sources")
    .insert({ name: `E2E review source ${t}`, kind: "rss", category: "news", feed_url: `https://example.org/${t}.xml` })
    .select("id")
    .single();
  if (error) throw error;
  await admin.from("news_items").insert({
    source_id: source.id,
    guid: `e2e-${t}`,
    title: `E2E waiting item ${t}`,
    url: `https://example.org/${t}`,
    published_at: new Date().toISOString(),
    kind: "news",
  });
  await page.goto("/admin");
  await page.getByRole("link", { name: /waiting for review/ }).click();
  await page.getByRole("button", { name: `Publish: E2E waiting item ${t}` }).click();
  await expect(page.getByRole("link", { name: `E2E waiting item ${t}` })).toHaveCount(0);
  const { data } = await admin.from("news_items").select("status").eq("guid", `e2e-${t}`).single();
  expect(data!.status).toBe("published");
  await admin.from("news_sources").delete().eq("id", source.id);
});

test("admins manage roles and erase an account, and see system readiness", async ({ page }) => {
  const me = await staff(page, "admin");
  const target = await createMember({ name: "E2E erasure request" });

  await page.goto("/admin/users");
  await page.getByLabel("Search members").fill(target.email);
  await page.getByLabel("Search members").press("Enter");
  const card = page.getByRole("listitem", { name: target.email });
  await expect(card).toBeVisible();
  await expect(card).not.toContainText(/journal|mood/i);

  await card.getByRole("button", { name: `Make editor: ${target.email}` }).click();
  await expect(card.getByText("Editor", { exact: true })).toBeVisible();
  const { data: roles } = await admin.from("user_roles").select("role").eq("user_id", target.id);
  expect(roles).toEqual([{ role: "editor" }]);
  await card.getByRole("button", { name: `Remove editor role from ${target.email}` }).click();
  await expect(card.getByText("Editor", { exact: true })).toHaveCount(0);

  // Admins can't demote or delete themselves here.
  await page.getByLabel("Search members").fill(me.email);
  await page.getByLabel("Search members").press("Enter");
  const mine = page.getByRole("listitem", { name: me.email });
  await expect(mine.getByText("You")).toBeVisible();
  await expect(mine.getByRole("button", { name: /admin/i })).toHaveCount(0);
  await expect(mine.getByRole("button", { name: "Delete account…" })).toHaveCount(0);

  await page.getByLabel("Search members").fill(target.email);
  await page.getByLabel("Search members").press("Enter");
  await card.getByRole("button", { name: "Delete account…" }).click();
  await card.getByLabel(`Type ${target.email} to confirm`).fill("someone-else@example.org");
  await card.getByRole("button", { name: "Delete account permanently" }).click();
  await expect(card.getByText("Type the member’s email address exactly to confirm.")).toBeVisible();
  await card.getByLabel(`Type ${target.email} to confirm`).fill(target.email);
  await card.getByRole("button", { name: "Delete account permanently" }).click();
  await expect(page.getByText("The account and all its data were deleted.")).toBeVisible();
  const { data: gone } = await admin.auth.admin.getUserById(target.id);
  expect(gone.user).toBeNull();
  const { data: log } = await admin
    .from("audit_log")
    .select("action, actor_id, metadata")
    .eq("entity_id", target.id)
    .order("created_at");
  expect(log!.map((l) => l.action)).toEqual(["admin.role_granted", "admin.role_revoked", "admin.account_deleted"]);
  expect(log!.every((l) => l.actor_id === me.id)).toBe(true);
  expect(JSON.stringify(log)).not.toContain(target.email);

  await page.getByRole("navigation", { name: "Admin sections" }).getByRole("link", { name: "System" }).click();
  const readiness = page.getByTestId("readiness");
  await expect(readiness.getByText("Database version")).toBeVisible();
  await expect(readiness).not.toContainText(/sb_secret_|e2e-only-cron-secret/);
  await expect(page.getByRole("cell", { name: "admin.account_deleted" }).first()).toBeVisible();
});

/** A valid mono 8 kHz 16-bit PCM WAV of silence. */
function silentWav(seconds: number) {
  const rate = 8000;
  const data = rate * seconds * 2;
  const b = Buffer.alloc(44 + data);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + data, 4);
  b.write("WAVE", 8);
  b.write("fmt ", 12);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(data, 40);
  return b;
}
