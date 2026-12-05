import { z } from "zod";
import { addDays } from "@/lib/dates";
import { type CheckableRecipe, isSafeFor, suitsDiets } from "./allergy";
import { type MealType, mealTypes, totalMinutes } from "./options";

export type PlannerRecipe = CheckableRecipe & {
  id: string;
  slug: string;
  meal_types: readonly string[];
  prep_minutes: number;
  cook_minutes: number;
  servings: number;
};

export type PlanSlot = { date: string; meal: MealType };
export type PlannedMeal = PlanSlot & { recipeId: string };

export const slotKey = (s: PlanSlot) => `${s.date}|${s.meal}`;

/** The Monday on or before a date key (YYYY-MM-DD). */
export function mondayOf(dateKey: string) {
  const day = new Date(`${dateKey}T12:00:00Z`).getUTCDay(); // 0 = Sunday
  return addDays(dateKey, -((day + 6) % 7));
}

export const weekDates = (weekStart: string) => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

export const isWeekStart = (dateKey: string) => /^\d{4}-\d{2}-\d{2}$/.test(dateKey) && mondayOf(dateKey) === dateKey;

/** Recipes this member can safely be offered: never an allergy conflict, and suits every diet they follow. */
export function eligibleRecipes<R extends PlannerRecipe>(
  recipes: readonly R[],
  member: { allergies: readonly string[]; diets: readonly string[] },
): R[] {
  return recipes.filter((r) => isSafeFor(r, member.allergies) && suitsDiets(r, member.diets));
}

/** Small deterministic hash for stable, varied tie-breaking. */
function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}

const isWeekday = (dateKey: string) => {
  const day = new Date(`${dateKey}T12:00:00Z`).getUTCDay();
  return day >= 1 && day <= 5;
};

/**
 * Fill the empty slots of a week from eligible recipes: right meal type, as
 * much variety as the library allows (least-used first, never the same recipe
 * twice in a day), and quicker recipes on weekdays.
 */
export function autoFillWeek(options: {
  weekStart: string;
  meals: readonly MealType[];
  filled: readonly PlannedMeal[];
  recipes: readonly PlannerRecipe[];
  seed: string;
}): PlannedMeal[] {
  const uses = new Map<string, number>();
  const byDay = new Map<string, Set<string>>();
  const taken = new Set(options.filled.map(slotKey));
  for (const f of options.filled) {
    uses.set(f.recipeId, (uses.get(f.recipeId) ?? 0) + 1);
    byDay.set(f.date, (byDay.get(f.date) ?? new Set()).add(f.recipeId));
  }

  const added: PlannedMeal[] = [];
  for (const date of weekDates(options.weekStart)) {
    for (const meal of mealTypes) {
      if (!options.meals.includes(meal) || taken.has(slotKey({ date, meal }))) continue;
      const today = byDay.get(date) ?? new Set<string>();
      const scored = options.recipes
        .filter((r) => r.meal_types.includes(meal) && !today.has(r.id))
        .map((r) => {
          const slow = isWeekday(date) && meal !== "breakfast" && totalMinutes(r) > 45 ? 2 : 0;
          return { r, score: (uses.get(r.id) ?? 0) * 10 + slow + hash(`${options.seed}|${date}|${meal}|${r.id}`) };
        })
        .sort((a, b) => a.score - b.score);
      const pick = scored[0]?.r;
      if (!pick) continue;
      added.push({ date, meal, recipeId: pick.id });
      uses.set(pick.id, (uses.get(pick.id) ?? 0) + 1);
      byDay.set(date, today.add(pick.id));
    }
  }
  return added;
}

/** What the model returns when asked to plan the week. */
export const aiMealPlanSchema = z.object({
  meals: z.array(z.object({ day: z.number().int(), meal: z.string(), recipe: z.string() })),
  note: z.string(),
});
export type AiMealPlan = z.infer<typeof aiMealPlanSchema>;

/**
 * Accept the model's picks only where they obey the planner's rules: a real
 * candidate (which already passed the allergy and diet checks), the right
 * meal type, an empty requested slot, and not the same recipe twice in a day.
 */
export function applyAiMealPlan(
  plan: AiMealPlan,
  options: {
    weekStart: string;
    meals: readonly MealType[];
    filled: readonly PlannedMeal[];
    candidates: readonly PlannerRecipe[];
  },
): PlannedMeal[] {
  const bySlug = new Map(options.candidates.map((c) => [c.slug, c]));
  const taken = new Set(options.filled.map(slotKey));
  const byDay = new Map<string, Set<string>>();
  for (const f of options.filled) byDay.set(f.date, (byDay.get(f.date) ?? new Set()).add(f.recipeId));
  const accepted: PlannedMeal[] = [];
  for (const pick of plan.meals) {
    if (pick.day < 1 || pick.day > 7) continue;
    const meal = pick.meal.toLowerCase() as MealType;
    if (!mealTypes.includes(meal) || !options.meals.includes(meal)) continue;
    const recipe = bySlug.get(pick.recipe);
    if (!recipe || !recipe.meal_types.includes(meal)) continue;
    const date = addDays(options.weekStart, pick.day - 1);
    const key = slotKey({ date, meal });
    const today = byDay.get(date) ?? new Set<string>();
    if (taken.has(key) || today.has(recipe.id)) continue;
    accepted.push({ date, meal, recipeId: recipe.id });
    taken.add(key);
    byDay.set(date, today.add(recipe.id));
  }
  return accepted;
}

/** The candidate list as shown to the model: no member data, only library recipes. */
export function describeRecipeCandidates(candidates: readonly PlannerRecipe[]) {
  return candidates
    .map((c) => `- ${c.slug}: "${c.title}" (${c.meal_types.join("/")}, ${totalMinutes(c)} min, serves ${c.servings})`)
    .join("\n");
}
