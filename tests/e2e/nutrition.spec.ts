import { expect, test, type Page } from "@playwright/test";
import { admin, createMember, signIn } from "./helpers";

// Recipes are created here (published, allergens reviewed) so the tests don't
// depend on seed content. Other published recipes may also exist locally.

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" });

const recipes = [
  {
    slug: "e2e-n-satay",
    title: "E2E satay bowl",
    meal_types: ["dinner"],
    suitable_for: [] as string[],
    // Deliberately NOT declared as peanuts: the keyword check must still catch it.
    ingredients: [
      { name: "peanut butter", quantity: 2, unit: "tbsp", aisle: "tins-jars", allergens: [] as string[] },
      { name: "rice noodles", quantity: 150, unit: "g", aisle: "dry-goods", allergens: [] as string[] },
    ],
  },
  {
    slug: "e2e-n-soup",
    title: "E2E tomato soup",
    meal_types: ["lunch", "dinner"],
    suitable_for: ["vegetarian", "vegan"],
    ingredients: [
      { name: "tomatoes", quantity: 400, unit: "g", aisle: "produce", allergens: [] as string[] },
      { name: "onion", quantity: 1, unit: "piece", aisle: "produce", allergens: [] as string[] },
      { name: "olive oil", quantity: 1, unit: "tbsp", aisle: "tins-jars", allergens: [] as string[] },
    ],
  },
  {
    slug: "e2e-n-porridge",
    title: "E2E porridge",
    meal_types: ["breakfast"],
    suitable_for: ["vegetarian"],
    ingredients: [
      { name: "rolled oats", quantity: 50, unit: "g", aisle: "dry-goods", allergens: ["gluten"] },
      { name: "milk", quantity: 200, unit: "ml", aisle: "dairy-eggs", allergens: ["milk"] },
    ],
  },
];

test.beforeAll(async () => {
  for (const r of recipes) {
    const { data, error } = await admin
      .from("recipes")
      .upsert(
        {
          slug: r.slug,
          title: r.title,
          summary: `${r.title} for testing.`,
          method: "Prepare everything.\nCook gently.\nServe.",
          servings: 2,
          prep_minutes: 5,
          cook_minutes: 15,
          meal_types: r.meal_types,
          suitable_for: r.suitable_for,
          allergens_reviewed: true,
          status: "published",
          published_at: new Date().toISOString(),
        },
        { onConflict: "slug" },
      )
      .select("id")
      .single();
    if (error) throw error;
    await admin.from("recipe_ingredients").delete().eq("recipe_id", data.id);
    const { error: e } = await admin
      .from("recipe_ingredients")
      .insert(r.ingredients.map((i, position) => ({ ...i, position, recipe_id: data.id })));
    if (e) throw e;
  }
});

async function memberWith(page: Page, prefs: { allergies?: string[]; dietary_preferences?: string[] }) {
  const member = await createMember();
  const { error } = await admin.from("user_preferences").update(prefs).eq("user_id", member.id);
  if (error) throw error;
  await signIn(page, member.email);
  return member;
}

async function planItems(userId: string) {
  const { data, error } = await admin
    .from("meal_plan_items")
    .select("plan_date, meal, source, recipe:recipes(slug, allergens)")
    .eq("user_id", userId);
  if (error) throw error;
  return data;
}

test("recipes that conflict with an allergy are hidden, and flagged if shown", async ({ page }) => {
  await memberWith(page, { allergies: ["peanuts"] });
  await page.goto("/explore/nutrition");
  await expect(page.getByTestId("nutrition-profile")).toContainText("no peanuts");
  await expect(page.getByRole("link", { name: "E2E tomato soup" })).toBeVisible();
  await expect(page.getByRole("link", { name: "E2E satay bowl" })).toHaveCount(0);
  await expect(page.getByText(/hidden because/)).toBeVisible();

  await page.getByRole("link", { name: "Show them anyway" }).click();
  await page.getByRole("link", { name: "E2E satay bowl" }).click();
  const warning = page.getByTestId("allergy-warning");
  await expect(warning).toContainText("Not suitable for your allergies");
  await expect(warning).toContainText("May contain peanuts (peanut butter)");
  await expect(page.getByRole("button", { name: "Add to plan" })).toHaveCount(0);
});

test("diets filter recipes, and meal filters narrow the list", async ({ page }) => {
  await memberWith(page, { dietary_preferences: ["vegan"] });
  await page.goto("/explore/nutrition");
  await expect(page.getByRole("link", { name: "E2E tomato soup" })).toBeVisible();
  await expect(page.getByRole("link", { name: "E2E porridge" })).toHaveCount(0);
  await page.getByRole("navigation", { name: "Filter by meal" }).getByRole("link", { name: "Breakfast" }).click();
  await expect(page).toHaveURL(/meal=breakfast/);
  await expect(page.getByRole("link", { name: "E2E tomato soup" })).toHaveCount(0);
});

test("a recipe can be saved, planned, shopped for and ticked off", async ({ page }) => {
  const member = await memberWith(page, { allergies: ["peanuts"] });
  await page.goto("/explore/nutrition/recipes/e2e-n-soup");
  await expect(page.getByRole("heading", { name: "E2E tomato soup" })).toBeVisible();
  await expect(page.getByText("Contains: none of the 14 main allergens")).toBeVisible();

  await page.getByRole("button", { name: 'Save "E2E tomato soup"' }).click();
  await expect(page.getByRole("button", { name: 'Remove "E2E tomato soup" from saved' })).toBeVisible();

  await page.getByRole("button", { name: "Add to plan" }).click();
  await expect(page.getByText(/Added to lunch on/)).toBeVisible();

  await page.goto("/explore/nutrition/planner");
  const day = page.getByTestId(`plan-day-${today()}`);
  await expect(day.getByRole("link", { name: "E2E tomato soup" })).toBeVisible();

  // The slot picker only offers safe recipes.
  await day.getByRole("button", { name: /^Add dinner on/ }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: /E2E tomato soup/ })).toBeVisible();
  await expect(dialog.getByRole("button", { name: /E2E satay bowl/ })).toHaveCount(0);
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Make a shopping list" }).click();
  await expect(page).toHaveURL(/\/explore\/nutrition\/shopping\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { name: "Fruit & veg" })).toBeVisible();
  await expect(page.getByText("tomatoes · 400 g")).toBeVisible();
  await expect(page.getByText("olive oil · 1 tbsp")).toBeVisible();
  await expect(page.getByText("3 of 3 still to get")).toBeVisible();

  await page.getByLabel(/^tomatoes/).check();
  await expect(page.getByText("2 of 3 still to get")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel(/^tomatoes/)).toBeChecked();

  await page.getByLabel("Add an item").fill("E2E oat milk");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByText("E2E oat milk")).toBeVisible();
  await page.getByRole("button", { name: "Remove ticked items" }).click();
  await expect(page.getByLabel(/^tomatoes/)).toHaveCount(0);

  await page.getByRole("button", { name: "Delete list" }).click();
  await expect(page).toHaveURL(/\/explore\/nutrition\/shopping$/);
  await expect(page.getByText("No shopping lists yet")).toBeVisible();

  await page.goto("/journey/saved");
  await expect(page.getByRole("link", { name: "E2E tomato soup" })).toBeVisible();

  await page.goto("/explore/nutrition/planner");
  await page.getByRole("button", { name: "Remove E2E tomato soup" }).click();
  await expect(page.getByTestId(`plan-day-${today()}`).getByRole("link", { name: "E2E tomato soup" })).toHaveCount(0);
  expect(await planItems(member.id)).toEqual([]);
});

test("filling the week never plans a recipe that conflicts with an allergy", async ({ page }) => {
  const member = await memberWith(page, { allergies: ["peanuts", "milk"] });
  await page.goto("/explore/nutrition/planner");
  await page.getByRole("button", { name: "Fill the gaps" }).click();
  await expect(page.getByText(/Added \d+ meals to your week\./)).toBeVisible();

  const items = await planItems(member.id);
  expect(items.length).toBeGreaterThan(0);
  for (const item of items) {
    expect(item.source).toBe("auto");
    expect(item.recipe!.slug).not.toBe("e2e-n-satay"); // undeclared peanuts
    expect(item.recipe!.slug).not.toBe("e2e-n-porridge"); // milk
    expect(item.recipe!.allergens).not.toContain("peanuts");
    expect(item.recipe!.allergens).not.toContain("milk");
  }

  await page.getByRole("button", { name: "Clear week" }).click();
  await expect(page.getByText("This week’s plan is cleared.")).toBeVisible();
  expect(await planItems(member.id)).toEqual([]);
});

test("the companion plans the week from safe recipes without seeing personal data", async ({ page }) => {
  const member = await memberWith(page, { allergies: ["peanuts"] });
  await page.goto("/explore/nutrition/planner");
  await page.getByLabel(/Anything for your companion/).fill("Quick dinners please");
  await page.getByRole("button", { name: "Plan with your companion" }).click();
  await expect(page.getByText(/Your companion has planned \d+ meals?\. Simulated plan \(test mode\)\./)).toBeVisible();

  const items = await planItems(member.id);
  expect(items.length).toBeGreaterThan(0);
  expect(items.every((i) => i.source === "ai" && i.recipe!.slug !== "e2e-n-satay")).toBe(true);
  const { data } = await admin.from("ai_requests").select("kind, context_scopes, status").eq("user_id", member.id);
  expect(data).toEqual([{ kind: "meal_plan", context_scopes: [], status: "completed" }]);
});

test("the food diary records meals and feelings, and can be exported and deleted", async ({ page }) => {
  await memberWith(page, {});
  await page.goto("/explore/nutrition/recipes/e2e-n-soup");
  await page.getByRole("link", { name: "Log it in my food diary" }).click();
  await expect(page).toHaveURL(/\/journey\/food\?recipe=e2e-n-soup/);
  await expect(page.getByLabel("What did you have?")).toHaveValue("E2E tomato soup");
  await expect(page.getByLabel("Lunch")).toBeChecked();

  await page.getByLabel("What did you have?").fill("E2E tomato soup with bread");
  await page.getByText("Hungry", { exact: true }).click();
  await page.getByText("Good", { exact: true }).click();
  await page.getByText("Comfortable", { exact: true }).click();
  await page.getByLabel("Notes (optional)").fill("Ate slowly at the table.");
  await page.getByRole("button", { name: "Add to diary" }).click();
  await expect(page.getByText("Added to your food diary.")).toBeVisible();

  const entry = page.getByRole("region", { name: "Today" });
  await expect(entry.getByText("E2E tomato soup with bread")).toBeVisible();
  await expect(entry.getByText("Before: hungry · Energy: good · Body: comfortable")).toBeVisible();
  await expect(page.getByTestId("diary-summary")).toHaveText(
    "1 entry · energy afterwards usually good · body usually felt comfortable",
  );

  const exported = await (await page.request.get("/api/account/export")).json();
  expect(exported.version).toBe(5);
  expect(exported.nutrition.foodDiary).toHaveLength(1);
  expect(exported.nutrition.foodDiary[0].description).toBe("E2E tomato soup with bread");

  await page.getByRole("button", { name: "Delete lunch entry" }).click();
  await expect(page.getByText("Nothing logged yet")).toBeVisible();
});

test("Explore links to nutrition", async ({ page }) => {
  await memberWith(page, {});
  await page.goto("/explore");
  await page
    .getByRole("region", { name: "Nutrition" })
    .getByRole("link", { name: /^Meal planner/ })
    .click();
  await expect(page.getByRole("heading", { name: "Meal planner", level: 1 })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Nutrition" })).toBeVisible();
});
