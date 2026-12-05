import { describe, expect, it } from "vitest";
import {
  allergensInText,
  allergyConflicts,
  type CheckableRecipe,
  isSafeFor,
  suitsDiet,
} from "@/features/nutrition/allergy";
import {
  aiMealPlanSchema,
  applyAiMealPlan,
  autoFillWeek,
  eligibleRecipes,
  mondayOf,
  type PlannerRecipe,
  weekDates,
} from "@/features/nutrition/planner";
import { buildShoppingList, formatQuantity, roundForShopping } from "@/features/nutrition/shopping";
import { allergenOptions } from "@/features/preferences/options";

const recipe = (
  ingredients: { name: string; allergens?: string[] }[],
  extra: Partial<CheckableRecipe> = {},
): CheckableRecipe => ({
  title: "Test recipe",
  allergens: [],
  suitable_for: [],
  ...extra,
  ingredients: ingredients.map((i) => ({ name: i.name, allergens: i.allergens ?? [] })),
});

describe("allergy checks never pass a conflicting food", () => {
  // One undeclared ingredient per allergen: the keyword backstop must catch each.
  const undeclared: Record<string, string[]> = {
    celery: ["celery sticks", "Celeriac"],
    gluten: ["plain flour", "wholemeal bread", "spaghetti", "rolled oats", "soy sauce", "couscous", "pearl barley"],
    crustaceans: ["king prawns", "crab meat", "lobster tail"],
    eggs: ["2 eggs", "mayonnaise", "egg noodles"],
    fish: ["salmon fillet", "anchovies", "Worcestershire sauce", "fish sauce", "tuna"],
    lupin: ["lupin flour"],
    milk: ["butter", "Greek yoghurt", "cheddar", "double cream", "crème fraîche", "ghee", "whey protein"],
    molluscs: ["mussels", "squid rings", "scallops"],
    mustard: ["Dijon mustard", "mustard seeds"],
    "tree-nuts": ["almonds", "walnut halves", "cashew nuts", "pine nuts", "almond milk", "mixed nuts"],
    peanuts: ["peanut butter", "salted peanuts", "satay sauce", "groundnut oil"],
    sesame: ["tahini", "sesame oil", "hummus", "za’atar"],
    soya: ["firm tofu", "soya milk", "edamame beans", "white miso", "tamari"],
    sulphites: ["red wine", "white wine vinegar", "dried apricots", "raisins"],
  };

  it("covers all 14 UK allergens", () => {
    expect(Object.keys(undeclared).sort()).toEqual(allergenOptions.map((o) => o.value).sort());
  });

  for (const [allergen, names] of Object.entries(undeclared)) {
    for (const name of names) {
      it(`flags undeclared ${allergen} in "${name}"`, () => {
        const conflicts = allergyConflicts(recipe([{ name }]), [allergen]);
        expect(conflicts).toEqual([expect.objectContaining({ allergy: allergen, reason: "ingredient" })]);
        expect(isSafeFor(recipe([{ name }]), [allergen])).toBe(false);
      });
    }
  }

  it("flags allergens declared on the recipe or an ingredient", () => {
    expect(allergyConflicts(recipe([{ name: "mystery sauce" }], { allergens: ["peanuts"] }), ["peanuts"])).toEqual([
      expect.objectContaining({ reason: "declared" }),
    ]);
    expect(isSafeFor(recipe([{ name: "mystery sauce", allergens: ["sesame"] }]), ["sesame"])).toBe(false);
  });

  it("flags a keyword in the title", () => {
    expect(isSafeFor(recipe([{ name: "noodles" }], { title: "Satay noodles" }), ["peanuts"])).toBe(false);
  });

  it("fails closed when a recipe lists no ingredients", () => {
    expect(allergyConflicts(recipe([]), ["milk"])).toEqual([expect.objectContaining({ reason: "unverified" })]);
  });

  it("matches custom allergies in singular or plural, any case", () => {
    expect(isSafeFor(recipe([{ name: "Kiwi fruit" }]), ["kiwi"])).toBe(false);
    expect(isSafeFor(recipe([{ name: "strawberry jam" }]), ["strawberries"])).toBe(false);
    expect(isSafeFor(recipe([{ name: "fresh strawberries" }]), ["strawberry"])).toBe(false);
    expect(isSafeFor(recipe([{ name: "Tomatoes" }]), ["tomato"])).toBe(false);
    expect(isSafeFor(recipe([{ name: "sliced mango" }]), ["Mango"])).toBe(false);
  });

  it("still flags every allergy when several apply", () => {
    const r = recipe([{ name: "peanut butter" }, { name: "milk" }, { name: "bread" }]);
    expect(allergyConflicts(r, ["peanuts", "milk", "gluten", "kiwi"]).map((c) => c.allergy)).toEqual([
      "peanuts",
      "milk",
      "gluten",
    ]);
  });

  it("keeps lookalikes from hiding a real allergen", () => {
    expect(allergensInText("almond milk")).toEqual(expect.arrayContaining(["tree-nuts"]));
    expect(allergensInText("almond milk")).not.toContain("milk");
    expect(allergensInText("peanut butter")).toEqual(["peanuts"]);
    expect(allergensInText("oat milk")).toEqual(["gluten"]);
    expect(allergensInText("coconut milk")).toEqual([]);
    expect(allergensInText("butter beans")).toEqual([]);
    expect(allergensInText("butternut squash")).toEqual([]);
    expect(allergensInText("rice noodles")).toEqual([]);
    expect(allergensInText("buckwheat flour")).toEqual([]);
    expect(allergensInText("nutmeg")).toEqual([]);
    expect(allergensInText("coconut")).toEqual([]);
    expect(allergensInText("aubergine (eggplant)")).toEqual([]);
  });

  it("passes recipes with no conflicts, and members with no allergies", () => {
    const dal = recipe([{ name: "red lentils" }, { name: "coconut milk" }, { name: "spinach" }]);
    expect(isSafeFor(dal, ["milk", "peanuts", "gluten"])).toBe(true);
    expect(isSafeFor(recipe([{ name: "peanut butter" }]), [])).toBe(true);
  });
});

describe("diet checks", () => {
  it("needs the editor's label", () => {
    expect(suitsDiet(recipe([{ name: "lentils" }]), "vegan")).toBe(false);
    expect(suitsDiet(recipe([{ name: "lentils" }], { suitable_for: ["vegan"] }), "vegan")).toBe(true);
  });

  it("rejects a label that the ingredients contradict", () => {
    const labelled = (name: string, diet: string) => recipe([{ name }], { suitable_for: [diet] });
    expect(suitsDiet(labelled("chicken stock", "vegetarian"), "vegetarian")).toBe(false);
    expect(suitsDiet(labelled("honey", "vegan"), "vegan")).toBe(false);
    expect(suitsDiet(labelled("butter", "vegan"), "vegan")).toBe(false);
    expect(suitsDiet(labelled("prawns", "vegetarian"), "vegetarian")).toBe(false);
    expect(suitsDiet(labelled("salmon", "pescatarian"), "pescatarian")).toBe(true);
    expect(suitsDiet(labelled("bacon", "pescatarian"), "pescatarian")).toBe(false);
    expect(suitsDiet(labelled("plain flour", "gluten-free"), "gluten-free")).toBe(false);
    expect(suitsDiet(labelled("cheddar", "dairy-free"), "dairy-free")).toBe(false);
    expect(suitsDiet(labelled("gelatine", "vegetarian"), "vegetarian")).toBe(false);
  });

  it("relies on the label for diets ingredients can't prove", () => {
    expect(suitsDiet(recipe([{ name: "rice" }], { suitable_for: ["halal"] }), "halal")).toBe(true);
    expect(suitsDiet(recipe([{ name: "rice" }]), "kosher")).toBe(false);
  });
});

const planner = (id: string, meal_types: string[], extra: Partial<PlannerRecipe> = {}): PlannerRecipe => ({
  id,
  slug: id,
  title: id,
  allergens: [],
  suitable_for: ["vegetarian"],
  ingredients: [{ name: "vegetables", allergens: [] }],
  meal_types,
  prep_minutes: 10,
  cook_minutes: 10,
  servings: 2,
  ...extra,
});

describe("meal planner", () => {
  const recipes = [
    planner("oats", ["breakfast"]),
    planner("toast", ["breakfast", "snack"], { ingredients: [{ name: "peanut butter", allergens: ["peanuts"] }] }),
    planner("soup", ["lunch"]),
    planner("salad", ["lunch"]),
    planner("dal", ["dinner"]),
    planner("stew", ["dinner"], { cook_minutes: 120 }),
    planner("chicken", ["dinner"], { suitable_for: [], ingredients: [{ name: "chicken thighs", allergens: [] }] }),
  ];

  it("finds the Monday of a week", () => {
    expect(mondayOf("2026-12-05")).toBe("2026-11-30"); // Saturday
    expect(mondayOf("2026-12-06")).toBe("2026-11-30"); // Sunday
    expect(mondayOf("2026-12-07")).toBe("2026-12-07"); // Monday
    expect(weekDates("2026-12-07")).toHaveLength(7);
  });

  it("offers only recipes that are safe and suit every diet", () => {
    const ids = eligibleRecipes(recipes, { allergies: ["peanuts"], diets: ["vegetarian"] }).map((r) => r.id);
    expect(ids).not.toContain("toast");
    expect(ids).not.toContain("chicken");
    expect(ids).toContain("dal");
  });

  it("fills only empty slots, with variety and quick weekday dinners", () => {
    const eligible = eligibleRecipes(recipes, { allergies: ["peanuts"], diets: ["vegetarian"] });
    const filled = [{ date: "2026-12-07", meal: "dinner" as const, recipeId: "dal" }];
    const added = autoFillWeek({
      weekStart: "2026-12-07",
      meals: ["breakfast", "lunch", "dinner"],
      filled,
      recipes: eligible,
      seed: "member",
    });
    expect(added).toHaveLength(20);
    expect(added.some((a) => a.date === "2026-12-07" && a.meal === "dinner")).toBe(false);
    expect(added.every((a) => a.recipeId !== "toast" && a.recipeId !== "chicken")).toBe(true);
    const lunches = added.filter((a) => a.meal === "lunch").map((a) => a.recipeId);
    expect(new Set(lunches)).toEqual(new Set(["soup", "salad"]));
    // Weekday dinners prefer the quick dal over the 2-hour stew where they can.
    const weekdayStews = added.filter((a) => a.meal === "dinner" && a.recipeId === "stew" && a.date < "2026-12-12");
    expect(weekdayStews.length).toBeLessThanOrEqual(2);
  });

  it("is deterministic for the same seed", () => {
    const args = { weekStart: "2026-12-07", meals: ["dinner"] as const, filled: [], recipes, seed: "x" };
    expect(autoFillWeek(args)).toEqual(autoFillWeek(args));
  });

  it("accepts AI picks only for candidates, valid slots and the right meal type", () => {
    const candidates = eligibleRecipes(recipes, { allergies: ["peanuts"], diets: [] });
    const plan = aiMealPlanSchema.parse({
      note: "",
      meals: [
        { day: 1, meal: "dinner", recipe: "dal" },
        { day: 1, meal: "breakfast", recipe: "toast" }, // allergy conflict: not a candidate
        { day: 2, meal: "lunch", recipe: "dal" }, // wrong meal type
        { day: 8, meal: "dinner", recipe: "stew" }, // outside the week
        { day: 3, meal: "Dinner", recipe: "invented-recipe" }, // not in the library
        { day: 1, meal: "dinner", recipe: "stew" }, // slot already taken by this plan
        { day: 4, meal: "snack", recipe: "oats" }, // meal not requested
        { day: 2, meal: "lunch", recipe: "soup" },
      ],
    });
    const accepted = applyAiMealPlan(plan, {
      weekStart: "2026-12-07",
      meals: ["breakfast", "lunch", "dinner"],
      filled: [],
      candidates,
    });
    expect(accepted).toEqual([
      { date: "2026-12-07", meal: "dinner", recipeId: "dal" },
      { date: "2026-12-08", meal: "lunch", recipeId: "soup" },
    ]);
  });
});

describe("shopping list", () => {
  it("scales, merges and rounds ingredients, grouped by aisle", () => {
    const lines = buildShoppingList([
      {
        servings: 2,
        recipe: {
          servings: 4,
          ingredients: [
            { name: "Red lentils", quantity: 250, unit: "g", aisle: "dry-goods" },
            { name: "chopped tomatoes", quantity: 1, unit: "tin", aisle: "tins-jars" },
            { name: "lemon", quantity: 1, unit: "piece", aisle: "produce" },
          ],
        },
      },
      {
        servings: 2,
        recipe: {
          servings: 2,
          ingredients: [
            { name: "red lentils", quantity: 0.5, unit: "kg", aisle: "dry-goods" },
            { name: "Lemon", quantity: 1, unit: "piece", aisle: "produce" },
            { name: "salt", quantity: null, unit: null, aisle: "herbs-spices" },
          ],
        },
      },
    ]);
    expect(lines).toEqual([
      { name: "lemon", quantity: 1.5, unit: "piece", aisle: "produce" },
      { name: "chopped tomatoes", quantity: 0.5, unit: "tin", aisle: "tins-jars" },
      { name: "Red lentils", quantity: 625, unit: "g", aisle: "dry-goods" },
      { name: "salt", quantity: null, unit: null, aisle: "herbs-spices" },
    ]);
  });

  it("rounds up to amounts you can buy", () => {
    expect(roundForShopping(123, "g")).toBe(125);
    expect(roundForShopping(0.3, "tin")).toBe(0.5);
    expect(roundForShopping(1, "piece")).toBe(1);
  });

  it("formats quantities for people", () => {
    expect(formatQuantity(1250, "g")).toBe("1.25 kg");
    expect(formatQuantity(0.5, "tin")).toBe("½ tin");
    expect(formatQuantity(2, "clove")).toBe("2 cloves");
    expect(formatQuantity(1.5, "piece")).toBe("1½");
    expect(formatQuantity(null, null)).toBe("");
  });
});
