import { expect, test } from "@playwright/test";
import { admin, createMember, signIn } from "./helpers";

// Timers use a fake clock (page.clock) so sessions can be fast-forwarded.

async function sessions(userId: string) {
  const { data, error } = await admin
    .from("practice_sessions")
    .select("studio, practice, completed_seconds")
    .eq("user_id", userId)
    .order("created_at");
  if (error) throw error;
  return data;
}

test.beforeAll(async () => {
  const { error } = await admin.from("activities").upsert(
    {
      slug: "e2e-yoga-flow",
      title: "E2E gentle yoga flow",
      summary: "Three gentle steps.",
      instructions: "1. Sit tall and breathe.\n2. Roll your shoulders back.\n3. Rest with eyes closed.",
      category: "yoga",
      duration_minutes: 5,
      status: "published",
      published_at: new Date().toISOString(),
    },
    { onConflict: "slug" },
  );
  if (error) throw error;
});

test("Explore links to every studio", async ({ page }) => {
  const member = await createMember();
  await signIn(page, member.email);
  await page.goto("/explore");
  for (const name of ["Breathe", "Meditate", "Yoga", "Sleep", "Sounds"]) {
    await expect(page.getByRole("link", { name: new RegExp(`^${name}`) })).toBeVisible();
  }
  await page.getByRole("link", { name: /^Breathe/ }).click();
  await expect(page.getByRole("heading", { name: "Breathe", level: 1 })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Studios" })).toBeVisible();
});

test("breathing guide follows the pattern and saves the session", async ({ page }) => {
  const member = await createMember();
  await signIn(page, member.email);
  await page.clock.install();
  await page.goto("/explore/breathe");
  await page.getByLabel("Box breathing").check();
  await page.getByLabel("1 min", { exact: true }).check();
  await page.getByRole("button", { name: "Begin" }).click();

  const guide = page.getByTestId("breathing-guide");
  await expect(guide.getByText("Breathe in").first()).toBeAttached();
  await expect(guide.getByText("Breath 1 of 4")).toBeVisible();
  await page.clock.runFor(5000);
  await expect(guide.getByText("Hold", { exact: true }).first()).toBeAttached();
  await page.clock.runFor(4000);
  await expect(guide.getByText("Breathe out").first()).toBeAttached();

  await page.clock.runFor(60_000);
  await expect(page.getByText("Well done.")).toBeVisible();
  await expect(page.getByText("Saved to your progress.", { exact: true })).toBeVisible();
  expect(await sessions(member.id)).toEqual([{ studio: "breathing", practice: "box", completed_seconds: 64 }]);
  const { data } = await admin
    .from("activity_completions")
    .select("category, duration_minutes")
    .eq("user_id", member.id);
  expect(data).toEqual([{ category: "breathing", duration_minutes: 1 }]);

  await page.reload();
  await expect(page.getByTestId("week-summary")).toHaveText("Last 7 days: 1 session · 1 minute");
});

test("breathing guide offers a still version for reduced motion", async ({ browser }) => {
  const member = await createMember();
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await signIn(page, member.email);
  await page.goto("/explore/breathe");
  await page.getByRole("button", { name: "Begin" }).click();
  const guide = page.getByTestId("breathing-guide");
  await expect(guide.locator(".rounded-full.size-64, .size-64")).toHaveCount(0);
  await expect(guide.getByText("Breathe in").first()).toBeVisible();
  await context.close();
});

test("meditation timer counts down, pauses, and saves when ended early", async ({ page }) => {
  const member = await createMember();
  await signIn(page, member.email);
  await page.clock.install();
  await page.goto("/explore/meditate");
  await expect(page.getByText("Guided recordings are on their way")).toBeVisible();
  await page.getByLabel("5 min", { exact: true }).check();
  await page.getByRole("button", { name: "Begin" }).click();

  const timer = page.getByRole("timer");
  await expect(timer).toHaveText("5:00");
  await page.clock.runFor(150_000);
  await expect(timer).toHaveText("2:30");
  await page.getByRole("button", { name: "Pause" }).click();
  await page.clock.runFor(60_000);
  await expect(timer).toHaveText("2:30");
  await page.getByRole("button", { name: "Resume" }).click();
  await page.clock.runFor(30_000);
  await expect(timer).toHaveText("2:00");
  await page.getByRole("button", { name: "End session" }).click();

  await expect(page.getByText("You sat for 3 minutes.")).toBeVisible();
  await expect(page.getByText("Saved to your progress.", { exact: true })).toBeVisible();
  const [saved] = await sessions(member.id);
  expect(saved.studio).toBe("meditation");
  expect(saved.completed_seconds).toBe(180);
});

test("yoga practice steps through instructions at the chosen pace", async ({ page }) => {
  const member = await createMember();
  await signIn(page, member.email);
  await page.clock.install();
  await page.goto("/explore/yoga");
  await page.getByRole("link", { name: /E2E gentle yoga flow/ }).click();
  await expect(page.getByRole("heading", { name: "E2E gentle yoga flow" })).toBeVisible();

  await page.getByLabel("Pace").click();
  await page.getByRole("option", { name: "30 seconds per step" }).click();
  await page.getByRole("button", { name: "Start practice" }).click();

  const player = page.getByTestId("step-player");
  await expect(player.getByText("Step 1 of 3")).toBeVisible();
  await expect(player.getByText("Sit tall and breathe.")).toBeVisible();
  await page.clock.runFor(31_000);
  await expect(player.getByText("Roll your shoulders back.")).toBeVisible();
  await page.clock.runFor(31_000);
  await expect(player.getByText("Rest with eyes closed.")).toBeVisible();
  await page.getByRole("button", { name: "Finish" }).click();

  await expect(page.getByText("Well done. Take a moment before you move on.")).toBeVisible();
  await expect(page.getByText("Saved to your progress.", { exact: true })).toBeVisible();
  const [saved] = await sessions(member.id);
  expect(saved).toMatchObject({ studio: "yoga", practice: "e2e-yoga-flow" });
  expect(saved.completed_seconds).toBeGreaterThanOrEqual(60);
});

test("sleep sounds fade out after the timer and count as practice", async ({ page }) => {
  const member = await createMember();
  await signIn(page, member.email);
  await page.clock.install();
  await page.goto("/explore/sleep");
  const player = page.getByTestId("soundscape-player-sleep");
  await player.getByLabel("Deep hush").check();
  await player.getByLabel("Stop after").click();
  await page.getByRole("option", { name: "15 minutes (fades out)" }).click();
  await player.getByRole("button", { name: "Play" }).click();
  await expect(player.getByText("15:00 left")).toBeVisible();

  await page.clock.runFor(15 * 60_000 + 1000);
  await expect(player.getByRole("button", { name: "Play" })).toBeVisible();
  await expect(page.getByText("Saved to your progress.", { exact: true })).toBeVisible();
  expect(await sessions(member.id)).toEqual([{ studio: "sleep", practice: "brown", completed_seconds: 900 }]);
  const { data } = await admin
    .from("activity_completions")
    .select("category, duration_minutes")
    .eq("user_id", member.id);
  expect(data).toEqual([{ category: "relaxation", duration_minutes: 15 }]);
});

test("published recordings play from private storage; drafts stay hidden", async ({ page }) => {
  const suffix = Date.now();
  const path = `sound/e2e-${suffix}.mp3`;
  const { error: uploadError } = await admin.storage
    .from("studio-audio")
    .upload(path, new Uint8Array([0xff, 0xfb, 0x90, 0x00]), { contentType: "audio/mpeg" });
  expect(uploadError).toBeNull();
  const { error } = await admin.from("audio_tracks").insert(
    [
      {
        slug: `e2e-stream-${suffix}`,
        title: `E2E stream ${suffix}`,
        description: "A recorded stream.",
        studio: "sound",
        duration_seconds: 300,
        storage_path: path,
        mime_type: "audio/mpeg",
        credit: "Recorded by the E2E team",
        licence: "CC BY 4.0",
        status: "published",
        published_at: new Date().toISOString(),
      },
      {
        slug: `e2e-draft-${suffix}`,
        title: `E2E draft ${suffix}`,
        description: "Not yet reviewed.",
        studio: "sound",
        duration_seconds: 300,
        storage_path: `sound/e2e-draft-${suffix}.mp3`,
        mime_type: "audio/mpeg",
      },
    ],
    { defaultToNull: false },
  );
  expect(error).toBeNull();

  const member = await createMember();
  await signIn(page, member.email);
  await page.goto("/explore/sounds");
  await expect(page.getByRole("heading", { name: `E2E stream ${suffix}` })).toBeVisible();
  await expect(page.getByText("Recorded by the E2E team · CC BY 4.0")).toBeVisible();
  await expect(page.getByText(`E2E draft ${suffix}`)).toHaveCount(0);
  const src = await page.getByLabel(`E2E stream ${suffix}`).getAttribute("src");
  expect(src).toContain("/storage/v1/object/sign/studio-audio/");
  expect((await page.request.get(src!)).status()).toBe(200);

  await admin.from("audio_tracks").delete().like("slug", `e2e-%-${suffix}`);
  await admin.storage.from("studio-audio").remove([path]);
});
