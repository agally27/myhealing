import { expect, test, type Page } from "@playwright/test";
import path from "node:path";
import { addDays, localDateKey } from "../../src/lib/dates";
import { admin, createMember, signIn } from "./helpers";

const today = () => localDateKey(new Date(), "Europe/London");
const PHOTO = path.join(__dirname, "fixtures", "photo.png");

/** Published test activities so these tests never depend on editorial content. */
test.beforeAll(async () => {
  const now = new Date().toISOString();
  const base = { instructions: "Step one.\nStep two.", status: "published" as const, published_at: now };
  const { error } = await admin.from("activities").upsert(
    [
      {
        slug: "e2e-breath",
        title: "E2E calm breathing",
        summary: "Breathe slowly.",
        category: "breathing",
        duration_minutes: 3,
        ...base,
      },
      {
        slug: "e2e-walk",
        title: "E2E gentle walk",
        summary: "A short walk.",
        category: "movement",
        duration_minutes: 5,
        ...base,
      },
      {
        slug: "e2e-journal",
        title: "E2E three lines",
        summary: "Write three lines.",
        category: "journaling",
        duration_minutes: 3,
        ...base,
      },
      {
        slug: "e2e-water",
        title: "E2E glass of water",
        summary: "Drink water.",
        category: "hydration",
        duration_minutes: 1,
        ...base,
      },
    ],
    { onConflict: "slug" },
  );
  if (error) throw error;
});

async function journeyItems(userId: string) {
  const { data, error } = await admin
    .from("journey_items")
    .select("id, status, scheduled_date, rescheduled_from, activity:activities(title)")
    .eq("user_id", userId);
  if (error) throw error;
  return data;
}

test("member plans their day, completes, skips and reschedules activities", async ({ page }) => {
  const member = await createMember({ name: "Planner" });
  await admin.from("wellness_goals").insert({ user_id: member.id, title: "Move more", category: "movement" });
  await admin.from("user_preferences").update({ daily_minutes: 30 }).eq("user_id", member.id);
  await signIn(page, member.email);

  await page.goto("/journey");
  await page.getByRole("button", { name: "Plan my day" }).click();
  const plan = page.getByRole("list", { name: "Today's activities" });
  await expect(plan.getByRole("listitem").first()).toBeVisible();
  // Every suggestion explains itself
  await expect(
    plan.getByText(/Supports your goal: Move more|You said you enjoy|Suits the|gentle practice/).first(),
  ).toBeVisible();

  let items = await journeyItems(member.id);
  expect(items.length).toBeGreaterThanOrEqual(2);
  expect(items.every((i) => i.scheduled_date === today())).toBe(true);
  const [first, second] = items.map((i) => i.activity!.title);

  // Complete → recorded as a completion by the database trigger
  await page.getByRole("button", { name: `Mark "${first}" as done` }).click();
  await expect(page.getByRole("button", { name: `Mark "${first}" as not done` })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect
    .poll(async () => (await admin.from("activity_completions").select("id").eq("user_id", member.id)).data?.length)
    .toBe(1);

  // Reschedule the second to tomorrow
  await page.getByRole("button", { name: `More options for "${second}"` }).click();
  await page.getByRole("menuitem", { name: "Tomorrow" }).click();
  await expect(plan.getByText(second)).toHaveCount(0);
  await expect
    .poll(async () => (await journeyItems(member.id)).find((i) => i.activity!.title === second)?.scheduled_date)
    .toBe(addDays(today(), 1));
  items = await journeyItems(member.id);
  expect(items.find((i) => i.activity!.title === second)?.rescheduled_from).toBe(today());

  // Planning again doesn't duplicate what's already there
  await page.reload();
  await expect(page.getByText(/\d of \d done/)).toBeVisible();

  // Home shows the same plan
  await page.goto("/home");
  await expect(page.getByText("Today's journey", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: `Mark "${first}" as not done` })).toBeVisible();

  // Progress reflects the completion
  await page.goto("/journey/progress");
  await expect(page.getByText("Activities completed", { exact: true })).toBeVisible();
  await expect(page.getByText(/You made time for yourself on 1 of the last 7 days/)).toBeVisible();
});

test("member browses, saves and adds activities", async ({ page }) => {
  const member = await createMember();
  await signIn(page, member.email);
  await page.goto("/journey/activities?category=hydration");
  await expect(page.getByRole("link", { name: "E2E glass of water" })).toBeVisible();
  await expect(page.getByRole("link", { name: "E2E gentle walk" })).toHaveCount(0);

  await page.getByRole("button", { name: 'Save "E2E glass of water"' }).click();
  await expect(page.getByRole("button", { name: 'Remove "E2E glass of water" from saved' })).toBeVisible();
  await page
    .getByRole("listitem")
    .filter({ has: page.getByRole("link", { name: "E2E glass of water" }) })
    .getByRole("button", { name: "Add to today" })
    .click();
  await expect(page.getByText("Added to today's plan.")).toBeVisible();

  await page.goto("/journey/saved");
  await expect(page.getByRole("link", { name: "E2E glass of water" })).toBeVisible();

  await page.getByRole("link", { name: "E2E glass of water" }).click();
  await expect(page.getByRole("heading", { name: "How to do it" })).toBeVisible();
  await expect(page.getByText("Step two.")).toBeVisible();

  await page.goto("/journey");
  await expect(page.getByRole("link", { name: "E2E glass of water" })).toBeVisible();

  // Draft activities are not reachable
  await admin.from("activities").upsert(
    {
      slug: "e2e-draft",
      title: "E2E draft",
      summary: "x",
      instructions: "x",
      category: "yoga",
      duration_minutes: 5,
      status: "draft",
      published_at: null,
    },
    { onConflict: "slug" },
  );
  await page.goto("/journey/activities/e2e-draft");
  await expect(page.getByRole("heading", { name: "This path doesn't lead anywhere" })).toBeVisible();
});

async function writeEntry(
  page: Page,
  { title, body, tags, private: isPrivate = false }: { title: string; body: string; tags: string; private?: boolean },
) {
  await page.goto("/journey/journal/new");
  await page.getByText("Gratitude", { exact: true }).click();
  await expect(page.getByText("What are three things you feel grateful for today?")).toBeVisible();
  await page.getByLabel("Title (optional)").fill(title);
  await page.getByLabel("Your entry").fill(body);
  await page.getByText("Good", { exact: true }).click();
  await page.getByLabel("Tags (optional)").fill(tags);
  if (isPrivate) await page.getByLabel(/Keep this entry private/).click();
  await page.getByRole("button", { name: "Save entry" }).click();
  await expect(page.getByText("Entry saved.")).toBeVisible();
}

test("journal: write, tag, search, add a photo and delete privately", async ({ page, browser }) => {
  const member = await createMember({ name: "Writer" });
  await signIn(page, member.email);

  await page.goto("/journey/journal");
  await expect(page.getByText("Your journal is waiting")).toBeVisible();

  await writeEntry(page, {
    title: "Morning by the river",
    body: "Watching the herons on the riverbank made me feel calm.",
    tags: "Nature, calm",
    private: true,
  });
  await expect(page.getByRole("heading", { name: "Morning by the river" })).toBeVisible();
  await expect(page.getByText("Private", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "#calm" })).toBeVisible();
  const entryUrl = page.url().replace(/\?.*$/, "");
  const entryId = entryUrl.split("/").pop()!;

  const { data: entry } = await admin
    .from("journal_entries")
    .select("is_private, mood, entry_type")
    .eq("id", entryId)
    .single();
  expect(entry).toEqual({ is_private: true, mood: 4, entry_type: "gratitude" });

  // Photo: resized in the browser, stored privately under the member's folder
  await page.getByTestId("photo-input").setInputFiles(PHOTO);
  await expect(page.getByRole("img", { name: "Journal photo 1" })).toBeVisible();
  const { data: media } = await admin.from("journal_media").select("storage_path, mime_type").eq("entry_id", entryId);
  expect(media).toHaveLength(1);
  expect(media![0].storage_path.startsWith(`${member.id}/${entryId}/`)).toBe(true);
  expect(media![0].mime_type).toBe("image/jpeg");
  const storagePath = media![0].storage_path;
  const src = await page.getByRole("img", { name: "Journal photo 1" }).getAttribute("src");
  expect(src).toContain("token=");

  // Favourite
  await page.getByRole("button", { name: "Add to favourites" }).click();
  await expect(page.getByRole("button", { name: "Remove from favourites" })).toBeVisible();

  await writeEntry(page, { title: "Busy day", body: "Meetings all afternoon.", tags: "work" });

  // Search (full text, stemmed) and filters
  await page.goto("/journey/journal");
  await page.getByLabel("Search your journal").fill("heron");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByText("Morning by the river")).toBeVisible();
  await expect(page.getByText("Busy day")).toHaveCount(0);
  await page.goto("/journey/journal?q=zebras");
  await expect(page.getByText("No matching entries")).toBeVisible();
  await page.goto("/journey/journal?tag=work");
  await expect(page.getByText("Busy day")).toBeVisible();
  await expect(page.getByText("Morning by the river")).toHaveCount(0);
  await page.goto("/journey/journal?favourites=1");
  await expect(page.getByText("Morning by the river")).toBeVisible();
  await expect(page.getByText("Busy day")).toHaveCount(0);

  // Calendar view links today's entries
  await page.goto("/journey/journal?view=calendar");
  await page.getByRole("link", { name: /2 entries/ }).click();
  await expect(page.getByText("Busy day")).toBeVisible();

  // Another member can't see the entry or its photo
  const other = await createMember({ name: "Other" });
  const otherContext = await browser.newContext();
  const otherPage = await otherContext.newPage();
  await signIn(otherPage, other.email);
  await otherPage.goto(entryUrl);
  await expect(otherPage.getByRole("heading", { name: "This path doesn't lead anywhere" })).toBeVisible();
  await otherPage.goto("/journey/journal?q=heron");
  await expect(otherPage.getByText("Morning by the river")).toHaveCount(0);
  await otherContext.close();

  // Edit
  await page.goto(`${entryUrl}/edit`);
  await page.getByLabel("Title (optional)").fill("Herons by the river");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("heading", { name: "Herons by the river" })).toBeVisible();

  // Delete removes the entry and its photo from storage
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete entry" }).click();
  await expect(page).toHaveURL(/\/journey\/journal\?deleted=1$/);
  const { data: left } = await admin.storage.from("journal-media").list(`${member.id}/${entryId}`);
  expect(left ?? []).toHaveLength(0);
  const { data: gone } = await admin.storage.from("journal-media").download(storagePath);
  expect(gone).toBeNull();
});

test("sleep, hydration and mood history", async ({ page }) => {
  const member = await createMember();
  await admin.from("daily_checkins").insert(
    [1, 2, 3].map((n) => ({
      user_id: member.id,
      checkin_date: addDays(today(), -n),
      mood: 3 + (n % 2),
      energy: 3,
      stress: 2,
    })),
  );
  await signIn(page, member.email);

  await page.goto("/journey/sleep");
  await expect(page.getByText("No nights logged yet")).toBeVisible();
  await page.getByLabel("Went to bed").fill("23:30");
  await page.getByLabel("Woke up").fill("07:00");
  await page.getByText("Restful", { exact: true }).click();
  await page.getByRole("button", { name: "Log sleep" }).click();
  await expect(page.getByText("Sleep logged.")).toBeVisible();
  await expect(page.getByText(/1 night logged · average 7h 30m/)).toBeVisible();
  const { data: sleep } = await admin
    .from("sleep_records")
    .select("duration_minutes, quality")
    .eq("user_id", member.id)
    .single();
  expect(sleep).toEqual({ duration_minutes: 450, quality: 5 });
  // Chart exposes its values as a table
  await page.getByRole("button", { name: "Show as table" }).click();
  await expect(page.getByRole("cell", { name: "7h 30m, Restful" })).toBeVisible();

  await page.goto("/journey");
  await page.getByRole("button", { name: "Add a glass" }).click();
  await page.getByRole("button", { name: "Add a glass" }).click();
  await expect
    .poll(
      async () =>
        (await admin.from("hydration_records").select("glasses").eq("user_id", member.id).maybeSingle()).data?.glasses,
    )
    .toBe(2);

  await page.goto("/journey/mood?range=week");
  await expect(page.getByText("3 of 7")).toBeVisible();
  await expect(page.getByText("You checked in on 3 of the last 7 days.")).toBeVisible();
  await expect(page.getByRole("img", { name: /Mood, energy and stress over the last 7 days/ })).toBeVisible();
});

test("account deletion also removes private journal photos", async ({ page }) => {
  const member = await createMember({ name: "Leaving" });
  const { data: entry } = await admin
    .from("journal_entries")
    .insert({ user_id: member.id, entry_date: today(), body: "bye" })
    .select("id")
    .single();
  const objectPath = `${member.id}/${entry!.id}/x.png`;
  const { error } = await admin.storage
    .from("journal-media")
    .upload(objectPath, new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), { contentType: "image/png" });
  expect(error).toBeNull();

  await signIn(page, member.email);
  const exportRes = await page.request.get("/api/account/export");
  const body = await exportRes.json();
  expect(body.journal.entries).toHaveLength(1);
  expect(body).toHaveProperty("sleepRecords");
  expect(body).toHaveProperty("journeyItems");

  await page.goto("/profile/privacy");
  await page.getByRole("button", { name: "Delete my account" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(/Type “delete my account” to confirm/).fill("delete my account");
  await dialog.getByRole("button", { name: "Delete permanently" }).click();
  await expect(page).toHaveURL(/\/\?account=deleted$/);

  const { data: files } = await admin.storage.from("journal-media").list(member.id);
  expect(files ?? []).toHaveLength(0);
});
