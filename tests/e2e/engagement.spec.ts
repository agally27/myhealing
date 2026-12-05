import { expect, test, type Page } from "@playwright/test";
import { admin, createMember, signIn } from "./helpers";

const SLUG = "e2e-four-small-steps";

test.beforeAll(async () => {
  const { data: existing } = await admin.from("challenges").select("id").eq("slug", SLUG).maybeSingle();
  if (existing) return;
  const { data, error } = await admin
    .from("challenges")
    .insert({
      slug: SLUG,
      title: "E2E four small steps",
      summary: "A test challenge.",
      description: "Four days.\n\nGo at your own pace.",
      theme: "nature",
      duration_days: 4,
    })
    .select("id")
    .single();
  if (error) throw error;
  const { error: daysError } = await admin.from("challenge_days").upsert(
    [1, 2, 3, 4].map((n) => ({ challenge_id: data.id, day_number: n, title: `E2E day ${n}`, prompt: `Prompt ${n}.` })),
    { onConflict: "challenge_id,day_number" },
  );
  if (daysError) throw daysError;
  const { error: pubError } = await admin
    .from("challenges")
    .update({ status: "published", published_at: new Date().toISOString() })
    .eq("id", data.id);
  if (pubError) throw pubError;
});

async function member(page: Page) {
  const m = await createMember();
  await signIn(page, m.email);
  return m;
}

const day = (page: Page, n: number) => page.getByRole("listitem", { name: new RegExp(`^Day ${n}: E2E day ${n}`) });

test("a challenge is self-paced: days in any order, nothing resets, pause and carry on", async ({ page }) => {
  const m = await member(page);
  await page.goto("/explore");
  await page
    .getByRole("region", { name: "Challenges & balance" })
    .getByRole("link", { name: /^Challenges/ })
    .click();
  await page.getByRole("link", { name: /E2E four small steps/ }).click();
  await expect(page.getByRole("heading", { name: "E2E four small steps", level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: "Mark day 1 done" })).toHaveCount(0);

  await page.getByRole("button", { name: "Join this challenge" }).click();
  await expect(page.getByTestId("challenge-progress")).toHaveText("0 of 4 days done");

  // Day 3 first, with a note: nothing is locked and nothing resets.
  await day(page, 3).getByText("Add a note (optional)").click();
  await day(page, 3).getByLabel("Note for day 3").fill("Sat by the canal.");
  await day(page, 3).getByRole("button", { name: "Mark day 3 done" }).click();
  await expect(page.getByTestId("challenge-progress")).toHaveText("1 of 4 days done");
  await expect(day(page, 3)).toContainText("“Sat by the canal.”");
  await expect(page.getByText("Next up: day 1. Missed a day? Nothing resets")).toBeVisible();

  await page.getByRole("button", { name: "Pause challenge" }).click();
  await expect(page.getByText("You paused this challenge. Your progress is kept.")).toBeVisible();
  await expect(page.getByRole("button", { name: /Mark day \d done/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Carry on" }).click();
  await expect(page.getByTestId("challenge-progress")).toHaveText("1 of 4 days done");

  for (const n of [1, 2, 4]) {
    await day(page, n)
      .getByRole("button", { name: `Mark day ${n} done` })
      .click();
    await expect(day(page, n)).toHaveAccessibleName(new RegExp(`, done$`));
  }
  await expect(page.getByTestId("challenge-progress")).toContainText(/^Completed on .+\. Well done\.$/);

  // Undoing a day re-opens it.
  await day(page, 2).getByRole("button", { name: "Mark day 2 as not done" }).click();
  await expect(page.getByTestId("challenge-progress")).toHaveText("3 of 4 days done");
  await day(page, 2).getByRole("button", { name: "Mark day 2 done" }).click();
  await expect(page.getByTestId("challenge-progress")).toContainText("Completed");
  await page.getByRole("button", { name: "Start again" }).click();
  await expect(page.getByTestId("challenge-progress")).toHaveText("0 of 4 days done");

  const { data: runs } = await admin
    .from("challenge_enrolments")
    .select("status")
    .eq("user_id", m.id)
    .order("created_at");
  expect(runs!.map((r) => r.status)).toEqual(["completed", "active"]);

  const exported = await (await page.request.get("/api/account/export")).json();
  expect(exported.version).toBe(7);
  expect(exported.challenges.runs).toHaveLength(2);
  expect(exported.challenges.checkins.map((c: { note: string | null }) => c.note)).toContain("Sat by the canal.");
});

test("time in nature is logged privately, totalled for the week and counts towards progress", async ({ page }) => {
  const m = await member(page);
  await page.goto("/explore/nature");
  await expect(page.getByTestId("nature-week")).toContainText("0 min");
  await expect(page.getByRole("link", { name: /Scientific Reports/ })).toHaveAttribute(
    "href",
    "https://doi.org/10.1038/s41598-019-44097-3",
  );
  await page.getByLabel("Minutes").fill("45");
  await page.getByText("Woodland", { exact: true }).click();
  await page.getByText("Calmer", { exact: true }).click();
  await page.getByLabel("Something you noticed (optional)").fill("Bluebells everywhere.");
  await page.getByRole("button", { name: "Log time outside" }).click();
  await expect(page.getByText("Time outside logged.")).toBeVisible();
  await expect(page.getByTestId("nature-week")).toContainText("45 min");
  await expect(page.getByText("“Bluebells everywhere.”")).toBeVisible();

  const { data } = await admin.from("activity_completions").select("category, duration_minutes").eq("user_id", m.id);
  expect(data).toEqual([{ category: "nature", duration_minutes: 45 }]);

  await page.getByRole("button", { name: /^Delete 45 min in woodland/ }).click();
  await expect(page.getByText("Nothing logged yet")).toBeVisible();
  const { data: after } = await admin.from("activity_completions").select("id").eq("user_id", m.id);
  expect(after).toEqual([]);
});

test("screen-free time can be logged with a reflection", async ({ page }) => {
  const m = await member(page);
  await page.goto("/explore/detox");
  await page.getByLabel("Minutes").fill("90");
  await page.getByText("Phone-free", { exact: true }).click();
  await page.getByLabel("What did you do instead? (optional)").fill("Read a novel");
  await page.getByText("Easier than expected", { exact: true }).click();
  await page.getByRole("button", { name: "Log screen-free time" }).click();
  await expect(page.getByText("Screen-free time logged.")).toBeVisible();
  await expect(page.getByTestId("detox-week")).toHaveText("1 h 30 min");
  await expect(page.getByText("Instead: Read a novel")).toBeVisible();

  const exported = await (await page.request.get("/api/account/export")).json();
  expect(exported.detoxSessions).toHaveLength(1);
  expect(exported.detoxSessions[0]).toMatchObject({ minutes: 90, kind: "phone-free", felt: "easier" });
  const { data } = await admin.from("activity_completions").select("category").eq("user_id", m.id);
  expect(data).toEqual([{ category: "relaxation" }]);
});
