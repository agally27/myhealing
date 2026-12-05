# Phase 5: Nutrition report

_Completed 2026-12-05 on branch `claude/myhealing-platform-spec-d5aslx`._

## What was implemented

Explore now has a **Nutrition** section (Recipes · Meal planner · Shopping lists), and My Journey has a **Food** tab for the food diary.

| Area               | Details                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Recipes**        | An editorial library with ingredients, method, timings, meal types, diet labels and declared allergens. The list is filtered by the member's allergies and diets from onboarding, and says how many recipes are hidden, with "Show them anyway". It can also be filtered by meal. A recipe that conflicts shows a clear warning (icon and words, not colour alone) and can't be planned. Recipes can be saved; they appear on the Saved page.                                                                                     |
| **Meal planner**   | A week view from Monday to Sunday, with breakfast, lunch, dinner and snack. Add a recipe to a slot from the recipe page or from the slot itself; the slot picker only lists recipes that suit the member. **Fill the gaps** uses a rule-based planner: right meal type, variety, nothing repeated in a day, and quicker meals on weekdays. **Plan with your companion** does the same with AI. Members can move between weeks and clear a week. If a member later adds an allergy, already-planned conflicting meals are flagged. |
| **Shopping lists** | Made from a week's plan: ingredients are scaled to the servings planned, merged by name and unit (kg with g, l with ml), rounded up to amounts you can buy, and grouped by aisle. Members can tick items (saved), add their own, remove ticked items and delete lists. Blank lists are also possible.                                                                                                                                                                                                                             |
| **Food diary**     | A mindful log with **no calorie counting**. Members record the meal, what they had, and optionally hunger before, energy afterwards, how their body felt and notes. A 7-day summary shows the usual energy and comfort. Entries can be deleted, and "Log it in my food diary" on a recipe pre-fills the form. A gentle signpost to Beat (the UK eating disorder charity) and the GP is shown.                                                                                                                                     |
| **Data rights**    | The export is now format **v5**, with the food diary, meal plans and shopping lists. Account deletion removes them all.                                                                                                                                                                                                                                                                                                                                                                                                           |

### How allergy safety works (it fails closed)

1. **Declared at the ingredient.** Each ingredient lists its UK allergens (the 14 that must be declared). A database trigger makes the recipe always include every ingredient's allergens. An editor can't remove one that an ingredient declares.
2. **Diet labels can't contradict allergens.** For example, a recipe can't be labelled vegan while containing milk, eggs or fish, and can't be labelled gluten-free with gluten. These are database checks.
3. **An editor must review the allergens before publishing.** A recipe can't be published until `allergens_reviewed` is true.
4. **The app scans ingredient names too.** Over 150 keywords cover the 14 allergens; "Worcestershire sauce" counts as fish, "hummus" as sesame, "satay" as peanuts. A match counts as a conflict even if nobody declared it, and the member is told which ingredient matched.
   - Lookalikes are handled per allergen: "coconut milk" isn't milk, but "almond milk" is still a tree nut.
   - Custom allergies such as "kiwi" are matched in singular or plural.
   - A recipe with no ingredient list conflicts with every allergy.
5. **The database guards the meal plan.** It refuses any planned recipe whose allergens, or whose title and ingredients for custom allergies, conflict with the member's allergies, whatever the app sends.
6. **The AI never sees allergies.** The companion only gets the list of recipes that already passed these checks, plus the member's optional note. Its picks are checked again before saving. The request is logged with no data categories.

## Database changes

Migration: `supabase/migrations/20261206000500_nutrition.sql`

- **`recipes`:** editorial content with `content_status`.
  - Checks: known allergens only, diet labels consistent with allergens, published needs a date, and allergens must be reviewed before publishing.
- **`recipe_ingredients`:** quantity, unit, note, aisle and allergens.
  - A trigger rolls ingredient allergens up to the recipe.
- **`food_diary_entries`:** owner-only.
- **`meal_plans`:** one per member per week; the week must start on a Monday.
- **`meal_plan_items`:** owner-only, with one recipe per slot.
  - The `guard_meal_plan_item` trigger enforces the allergy check and keeps items inside the plan's week.
  - Restrictive policies allow published recipes only.
- **`shopping_lists`** and **`shopping_list_items`:** owner-only. A composite foreign key stops anyone adding to another member's list.
- **Altered:**
  - `favourites` now allows `recipe`.
  - `ai_requests.kind` now allows `meal_plan`.
- **Seed (local only, draft):** 9 everyday recipes written by the development team, with `allergens_reviewed = false`. `npm run db:dev-publish` publishes them locally for preview; hosted environments never get them.

## Files

- **Feature module:** `src/features/nutrition/`
  - `allergy.ts`, `planner.ts`, `shopping.ts`: pure, unit-tested engines.
  - `options.ts`, `schemas.ts`, `actions.ts`, `nav.ts`, `server/service.ts`.
  - `components/`: recipe card and badges, save button, add-to-plan form, slot picker, plan controls, shopping list, diary form, and the diary and new-list buttons.
- **Pages:**
  - `src/app/(app)/explore/nutrition/`, containing `layout.tsx`, `page.tsx`, `recipes/[slug]`, `planner`, `shopping` and `shopping/[id]`.
  - `src/app/(app)/journey/food/page.tsx`.
- **Changed:**
  - The Explore hub now has a Nutrition section.
  - Journey nav has a Food tab.
  - The Saved page shows recipes.
  - The export is v5.
  - The `meal_plan` AI kind and `MEAL_PLAN_SYSTEM` prompt were added.
  - Routes, the dev-publish script, README and regenerated types.
- **Tests:**
  - `tests/unit/nutrition.test.ts`
  - `supabase/tests/database/05_nutrition.test.sql`
  - `tests/e2e/nutrition.spec.ts`

## Configuration needed (your side)

1. **Apply the migration** to each hosted project: `npx supabase db push`.
2. **Add recipes.** The library starts empty in hosted environments, and every page says recipes are on their way. For each recipe, an editor:
   - inserts the recipe and its ingredients, declaring each ingredient's allergens;
   - checks the declarations against real product labels;
   - sets `allergens_reviewed = true` and publishes.

   You can reuse the 9 draft seed recipes as a starting point, but they need this review. The Phase 7 admin dashboard will make this easier.

3. **Privacy notice:** add the food diary, meal plans and shopping lists. Note that allergies and diets are used to filter recipes, and are never sent to the AI provider.
4. **No nutrition API is needed.** The plan mentioned USDA FoodData Central for nutrition data. The food diary deliberately doesn't count calories (see below), so no key is needed. If you later want nutrient information on recipes, that can be added as an editorial field.

## Decisions worth checking

- **No calorie counting.** For a holistic wellbeing app, the diary records how food leaves you feeling rather than numbers. Calorie tracking can be harmful for people with a history of disordered eating. Tell me if you want nutritional information added.
- **Halal, kosher and low FODMAP** can't be verified from ingredient names, so a recipe counts as suitable only if an editor has labelled it.

## Tests run

| Suite                   | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Typecheck, lint, format | Clean                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Unit (Vitest)           | **157 passed**, 75 new. These include 59 cases of undeclared allergens across all 14 UK allergens, each of which must be caught. They also cover declared allergens, custom allergies in singular and plural, failing closed with no ingredients, lookalikes ("coconut milk", "butter beans", "nutmeg") that must not hide real allergens, diet checks, the week planner, AI pick validation, and shopping-list scaling, merging, rounding and formatting. |
| Database (pgTAP)        | **147 passed**, 28 new. They cover:<br>• allergen roll-up that can't be undone, and diet and allergen consistency;<br>• publishing blocked until allergens are reviewed;<br>• members seeing published recipes only;<br>• the meal-plan allergy guard for declared allergens, custom terms and swaps;<br>• week bounds;<br>• privacy between members and account deletion.                                                                                 |
| End-to-end (Playwright) | **74 passed** across desktop and mobile. That includes 7 new nutrition tests, each run on both (see below).                                                                                                                                                                                                                                                                                                                                                |
| Build                   | `next build` passes                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Visual check            | Explore, recipes, a recipe, a conflicting recipe, the planner, a shopping list and the diary, in light and dark, on desktop and mobile (28 screenshots). No console errors and no horizontal overflow.                                                                                                                                                                                                                                                     |

The new nutrition E2E tests cover:

- A recipe with **undeclared** peanuts is hidden for a peanut-allergic member and flagged when shown anyway.
- Diet and meal filters.
- Save, plan, then the shopping list: tick (survives a reload), add, remove ticked, delete.
- The slot picker never offering an unsafe recipe.
- "Fill the gaps" never planning a conflicting recipe.
- The companion planning from safe recipes, logged with no data categories.
- Food diary entry, summary, export v5 and delete.
- Explore navigation.

**Not tested against the live Anthropic API**, as in Phase 3: the meal planner was tested with the simulated provider.

## Errors found and fixed

- **The warning named the recipe title instead of the ingredient** (for example "satay"). The match was still caught, but ingredients are now checked first, so the warning names the ingredient that matched.
- **Duplicated weekday in headings** ("Mon Mon 30 Nov") on the planner and diary.
- **Plural custom allergies:** "strawberries" now matches "strawberry", and the other way round.
- **Test-only:** an RLS update affects no rows rather than raising an error, so that test checks nothing changed. Chips are clicked by their visible text.
