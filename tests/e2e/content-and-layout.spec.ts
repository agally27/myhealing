import { expect, test } from "@playwright/test";
import { admin, createMember, signIn } from "./helpers";

test("draft affirmations are never shown; published ones are", async ({ page }) => {
  const member = await createMember();
  await signIn(page, member.email);

  const { count: published } = await admin
    .from("affirmations")
    .select("*", { count: "exact", head: true })
    .eq("status", "published");
  if (!published) {
    await expect(page.getByText("Affirmations are on their way")).toBeVisible();
  }

  const body = `E2E affirmation ${Date.now()}`;
  const { data: created } = await admin
    .from("affirmations")
    .insert({ body, status: "published", published_at: new Date().toISOString() })
    .select("id")
    .single();
  try {
    await page.reload();
    await expect(page.getByText("Affirmations are on their way")).toHaveCount(0);
    await expect(page.locator("blockquote")).not.toHaveText(/Seed draft/);
  } finally {
    await admin.from("affirmations").delete().eq("id", created!.id);
  }
});

test("navigation adapts to the device", async ({ page, isMobile }) => {
  const member = await createMember();
  await signIn(page, member.email);
  const sidebar = page.locator("aside").filter({ has: page.getByRole("navigation", { name: "Primary" }) });
  const bottom = page.locator("nav.fixed");
  if (isMobile) {
    await expect(bottom).toBeVisible();
    await expect(sidebar).toBeHidden();
    await bottom.getByRole("link", { name: "Profile" }).click();
  } else {
    await expect(sidebar).toBeVisible();
    await expect(bottom).toBeHidden();
    await sidebar.getByRole("link", { name: "Profile" }).click();
  }
  await expect(page).toHaveURL(/\/profile$/);
  for (const path of ["/journey", "/explore", "/companion"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
  // No horizontal overflow on any core page
  for (const path of ["/home", "/profile/preferences", "/profile/privacy"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `${path} overflows horizontally`).toBeLessThanOrEqual(0);
  }
});
