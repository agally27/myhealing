import { expect, test } from "@playwright/test";
import { PASSWORD, admin, createMember, signIn, uniqueEmail } from "./helpers";

test.describe("authentication", () => {
  test("protected pages redirect signed-out visitors to sign in", async ({ page }) => {
    await page.goto("/home");
    await expect(page).toHaveURL(/\/sign-in\?next=%2Fhome/);
    await page.goto("/profile/privacy");
    await expect(page).toHaveURL(/\/sign-in\?next=%2Fprofile%2Fprivacy/);
  });

  test("wrong password shows a calm, non-revealing error", async ({ page }) => {
    const member = await createMember();
    await page.goto("/sign-in");
    await page.getByLabel("Email").fill(member.email);
    await page.getByLabel("Password", { exact: true }).fill("not-the-password-1");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByRole("alert").filter({ hasText: "didn't work" })).toBeVisible();
    await expect(page).toHaveURL(/\/sign-in/);
  });

  test("sign-up validates input and requires consent", async ({ page }) => {
    await page.goto("/sign-up");
    await page.getByLabel("What should we call you?").fill("Sam");
    await page.getByLabel("Email").fill(uniqueEmail());
    await page.getByLabel("Password").fill("short");
    await page.getByRole("button", { name: "Begin my journey" }).click();
    await expect(page.getByText("Use at least 10 characters")).toBeVisible();
    await expect(page.getByText("Please confirm to continue")).toBeVisible();
  });

  test("signed-in members skip the landing and sign-in pages", async ({ page }) => {
    const member = await createMember();
    await signIn(page, member.email);
    await page.goto("/");
    await expect(page).toHaveURL(/\/home$/);
    await page.goto("/sign-in");
    await expect(page).toHaveURL(/\/home$/);
  });
});

test("new member signs up, completes onboarding and checks in", async ({ page }) => {
  const email = uniqueEmail("journey");

  // Sign up
  await page.goto("/sign-up");
  await page.getByLabel("What should we call you?").fill("Robin");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Begin my journey" }).click();
  await expect(page).toHaveURL(/\/onboarding$/);

  // Onboarding cannot be bypassed by visiting app pages directly
  await page.goto("/home");
  await expect(page).toHaveURL(/\/onboarding$/);

  // 1. Welcome — name pre-filled from sign-up
  await expect(page.getByLabel("What should we call you?")).toHaveValue("Robin");
  await page.getByRole("button", { name: "Continue" }).click();
  // 2. Goals
  await page.getByText("Sleep more restfully").click();
  await page.getByText("Feel calmer day to day").click();
  await page.getByRole("button", { name: "Continue" }).click();
  // 3. Interests — skipped
  await expect(page.getByRole("heading", { name: "What are you curious about?" })).toBeVisible();
  await page.getByRole("button", { name: "Skip for now" }).click();
  // 4. Lifestyle
  await page.getByText("15 min").click();
  await page.getByRole("button", { name: "Continue" }).click();
  // 5. Experience — skipped
  await page.getByRole("button", { name: "Skip for now" }).click();
  // 6. Nutrition
  await page.getByText("Peanuts").click();
  await page.getByLabel("Anything else? (comma separated)").fill("Kiwi");
  await page.getByRole("button", { name: "Continue" }).click();
  // 7. Content — skipped
  await page.getByRole("button", { name: "Skip for now" }).click();
  // 8. Privacy & AI — grant one scope
  await page.getByText("Mood, energy & stress check-ins").click();
  await page.getByRole("button", { name: "Finish", exact: true }).click();

  // Home
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Robin");
  await expect(page.getByText("Sleep more restfully")).toBeVisible();
  await expect(page.getByText("Feel calmer day to day")).toBeVisible();

  // Data actually persisted
  const { data: users } = await admin.auth.admin.listUsers({ perPage: 1000 });
  const userId = users.users.find((u) => u.email === email)!.id;
  const { data: prefs } = await admin.from("user_preferences").select("*").eq("user_id", userId).single();
  expect(prefs?.allergies).toEqual(["peanuts", "kiwi"]);
  expect(prefs?.daily_minutes).toBe(15);
  expect(prefs?.interests).toEqual([]);
  const { data: ai } = await admin.from("ai_permissions").select("*").eq("user_id", userId).single();
  expect(ai).toMatchObject({ allow_mood: true, allow_journal: false, allow_goals: false });

  // Daily check-in
  const checkin = page
    .getByRole("region", { name: "Daily check-in" })
    .or(page.locator('[aria-labelledby="checkin-title"]'));
  await checkin.getByText("Good", { exact: true }).first().click(); // mood
  await checkin.locator('input[name="energy"][value="3"]').check({ force: true });
  await checkin.locator('input[name="stress"][value="2"]').check({ force: true });
  await checkin.getByRole("button", { name: "Save check-in" }).click();
  await expect(page.getByText("Check-in saved")).toBeVisible();
  await expect(checkin.getByText("Steady")).toBeVisible();

  const { data: rows } = await admin.from("daily_checkins").select("mood, energy, stress").eq("user_id", userId);
  expect(rows).toEqual([{ mood: 4, energy: 3, stress: 2 }]);

  // Complete a goal
  await page.getByRole("button", { name: 'Mark "Sleep more restfully" as achieved' }).click();
  await expect(page.getByRole("button", { name: 'Mark "Sleep more restfully" as not done' })).toBeVisible();
  await expect
    .poll(
      async () =>
        (
          await admin
            .from("wellness_goals")
            .select("status")
            .eq("user_id", userId)
            .eq("title", "Sleep more restfully")
            .single()
        ).data?.status,
    )
    .toBe("completed");

  // Sign out and back in
  await page.goto("/profile");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await signIn(page, email);
});

test("member can personalise which dashboard sections they see", async ({ page }) => {
  const member = await createMember({ name: "Ari" });
  await signIn(page, member.email);
  await expect(page.locator("#affirmation-title")).toBeVisible();
  await page.getByRole("button", { name: "Customise" }).click();
  await page.getByRole("switch", { name: "Today's affirmation" }).click();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.locator("#affirmation-title")).toHaveCount(0);
  await page.reload();
  await expect(page.locator("#affirmation-title")).toHaveCount(0);
  await expect(page.locator("#checkin-title")).toBeVisible();
});
