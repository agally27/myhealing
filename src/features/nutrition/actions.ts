"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fail, type ActionResult } from "@/lib/action-result";
import { addDays, formatDateKey, localDateKey } from "@/lib/dates";
import { shoppingListPath } from "@/lib/routes";
import { requireMember } from "@/server/auth/session";
import { AiError } from "@/server/ai/errors";
import { MEAL_PLAN_SYSTEM } from "@/server/ai/prompts";
import { runStructured } from "@/server/ai/run";
import { createSupabaseServerClient } from "@/server/db/server";
import { allergyConflicts, describeConflicts, suitsDiets } from "./allergy";
import { mealLabels, type MealType } from "./options";
import {
  aiMealPlanSchema,
  applyAiMealPlan,
  autoFillWeek,
  describeRecipeCandidates,
  eligibleRecipes,
  isWeekStart,
  mondayOf,
  type PlannedMeal,
  weekDates,
} from "./planner";
import { diaryEntrySchema, fillWeekSchema, idSchema, planItemSchema, shoppingItemSchema } from "./schemas";
import {
  AllergyConflictError,
  addDiaryEntry,
  addPlanItems,
  addShoppingItem,
  clearPlan,
  createShoppingList,
  deleteDiaryEntry,
  deleteShoppingItems,
  deleteShoppingList,
  ensurePlan,
  getPlan,
  getRecipe,
  listRecipes,
  nutritionProfile,
  type PlanItem,
  removePlanItem,
  setRecipeSaved,
  setShoppingItemChecked,
} from "./server/service";
import { buildShoppingList } from "./shopping";

const sorry = "Something went wrong. Please try again.";
const allergyRefusal = "That recipe conflicts with your allergies, so it can’t be added to your plan.";
const AI_CANDIDATE_LIMIT = 40;

const toPlanned = (items: PlanItem[]): PlannedMeal[] =>
  items.map((i) => ({ date: i.plan_date, meal: i.meal as MealType, recipeId: i.recipe_id }));

/** Plans can cover last week to a year ahead. */
function weekInRange(week: string, today: string) {
  return isWeekStart(week) && week >= addDays(today, -13) && week <= addDays(today, 366);
}

export async function setRecipeSavedAction(formData: FormData): Promise<ActionResult> {
  const parsed = z
    .object({ recipeId: z.uuid(), saved: z.enum(["true", "false"]) })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid request.");
  const { user } = await requireMember();
  try {
    const supabase = await createSupabaseServerClient();
    await setRecipeSaved(supabase, user.id, parsed.data.recipeId, parsed.data.saved === "true");
  } catch (err) {
    console.error("[nutrition] save recipe failed", err);
    return fail(sorry);
  }
  refresh();
  return { ok: true };
}

/** Add one recipe to a slot in the member's plan (replacing what's there). */
export async function addToPlanAction(formData: FormData): Promise<ActionResult> {
  const parsed = planItemSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please choose a day and a meal.");
  const { recipeId, date, meal, servings } = parsed.data;
  const { user, profile } = await requireMember();
  const today = localDateKey(new Date(), profile.timezone);
  const week = mondayOf(date);
  if (!weekInRange(week, today)) return fail("Choose a day between last week and a year from now.");
  try {
    const supabase = await createSupabaseServerClient();
    const [recipe, member] = await Promise.all([
      getRecipe(supabase, { id: recipeId }),
      nutritionProfile(supabase, user.id),
    ]);
    if (!recipe) return fail("That recipe isn’t available.");
    const conflicts = allergyConflicts(recipe, member.allergies);
    if (conflicts.length) return fail(`${allergyRefusal} ${describeConflicts(conflicts).join("; ")}.`);
    if (!recipe.meal_types.includes(meal))
      return fail(`This recipe isn’t suggested for ${mealLabels[meal].toLowerCase()}.`);
    const planId = await ensurePlan(supabase, user.id, week);
    await addPlanItems(supabase, user.id, planId, [{ date, meal, recipeId, servings, source: "manual" }]);
  } catch (err) {
    if (err instanceof AllergyConflictError) return fail(allergyRefusal);
    console.error("[nutrition] add to plan failed", err);
    return fail(sorry);
  }
  refresh();
  return { ok: true, message: `Added to ${mealLabels[meal].toLowerCase()} on ${formatDateKey(date)}.` };
}

export async function removePlanItemAction(formData: FormData): Promise<ActionResult> {
  const parsed = idSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid request.");
  const { user } = await requireMember();
  try {
    const supabase = await createSupabaseServerClient();
    await removePlanItem(supabase, user.id, parsed.data.id);
  } catch (err) {
    console.error("[nutrition] remove meal failed", err);
    return fail(sorry);
  }
  refresh();
  return { ok: true };
}

export async function clearWeekAction(formData: FormData): Promise<ActionResult> {
  const parsed = z.object({ week: z.string() }).safeParse(Object.fromEntries(formData));
  if (!parsed.success || !isWeekStart(parsed.data.week)) return fail("Invalid request.");
  const { user } = await requireMember();
  try {
    const supabase = await createSupabaseServerClient();
    const plan = await getPlan(supabase, user.id, parsed.data.week);
    if (plan) await clearPlan(supabase, user.id, plan.id);
  } catch (err) {
    console.error("[nutrition] clear week failed", err);
    return fail(sorry);
  }
  refresh();
  return { ok: true, message: "This week’s plan is cleared." };
}

/**
 * Fill the empty slots of a week, either with the rule-based planner or with
 * the companion. Both choose only from recipes that already passed the
 * allergy and diet checks; the companion is never sent the member's
 * allergies, diets or diary, only the safe recipe list and their note.
 */
export async function fillWeekAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = fillWeekSchema.safeParse({
    week: formData.get("week"),
    meals: formData.getAll("meals"),
    note: formData.get("note") ?? undefined,
  });
  if (!parsed.success) return fail("Please choose which meals to plan.", z.flattenError(parsed.error).fieldErrors);
  const mode = formData.get("mode") === "companion" ? "companion" : "rules";
  const { week, meals, note } = parsed.data;
  const { user, profile } = await requireMember();
  const today = localDateKey(new Date(), profile.timezone);
  if (!weekInRange(week, today)) return fail("Choose a week between last week and a year from now.");

  let added: PlannedMeal[] = [];
  let message: string;
  try {
    const supabase = await createSupabaseServerClient();
    const [recipes, member, plan] = await Promise.all([
      listRecipes(supabase),
      nutritionProfile(supabase, user.id),
      getPlan(supabase, user.id, week),
    ]);
    if (recipes.length === 0) return fail("There are no recipes in the library yet. Please check back soon.");
    const eligible = eligibleRecipes(recipes, member);
    if (eligible.length === 0) {
      return fail("We couldn’t find recipes that suit your allergies and diet yet. New recipes are added regularly.");
    }
    const filled = toPlanned(plan?.items ?? []);
    const fillRules = () =>
      autoFillWeek({ weekStart: week, meals, filled, recipes: eligible, seed: `${user.id}|${week}` });

    if (mode === "companion") {
      try {
        const candidates = eligible.slice(0, AI_CANDIDATE_LIMIT);
        const result = await runStructured(supabase, "meal_plan", [], {
          system: { stable: MEAL_PLAN_SYSTEM },
          prompt: `Plan these meals: ${meals.join(", ")}, for days 1–7 of the week starting ${week}.\nAlready planned (leave these alone): ${
            filled.length
              ? filled.map((f) => `day ${weekDates(week).indexOf(f.date) + 1} ${f.meal}`).join(", ")
              : "nothing"
          }.\n${note ? `<member_note>${note}</member_note>\n` : ""}\nCandidate recipes:\n${describeRecipeCandidates(candidates)}`,
          schema: aiMealPlanSchema,
          effort: "low",
          simulate: () => ({
            note: "Simulated plan (test mode).",
            meals: autoFillWeek({ weekStart: week, meals, filled, recipes: candidates, seed: "simulated" }).map(
              (m) => ({
                day: weekDates(week).indexOf(m.date) + 1,
                meal: m.meal,
                recipe: candidates.find((c) => c.id === m.recipeId)!.slug,
              }),
            ),
          }),
        });
        added = applyAiMealPlan(result, { weekStart: week, meals, filled, candidates });
        message = added.length
          ? `Your companion has planned ${added.length} ${added.length === 1 ? "meal" : "meals"}. ${result.note.replace(/\s+/g, " ").trim().slice(0, 240)}`
          : "Your companion couldn’t add anything new, so we’ve filled the gaps for you.";
        if (!added.length) added = fillRules();
      } catch (err) {
        if (err instanceof AiError && (err.code === "rate_limited" || err.code === "unconfigured"))
          return fail(err.message);
        added = fillRules();
        message = "Your companion couldn’t plan right now, so we’ve filled the gaps for you.";
      }
    } else {
      added = fillRules();
      message = added.length
        ? `Added ${added.length} ${added.length === 1 ? "meal" : "meals"} to your week.`
        : "Your week is already full for those meals.";
    }

    // Final check before saving: nothing that conflicts, whatever produced it.
    const byId = new Map(recipes.map((r) => [r.id, r]));
    added = added.filter((m) => {
      const r = byId.get(m.recipeId);
      return r !== undefined && allergyConflicts(r, member.allergies).length === 0 && suitsDiets(r, member.diets);
    });
    if (added.length) {
      const planId = plan?.id ?? (await ensurePlan(supabase, user.id, week));
      await addPlanItems(
        supabase,
        user.id,
        planId,
        added.map((m) => ({
          ...m,
          servings: byId.get(m.recipeId)!.servings,
          source: mode === "companion" ? "ai" : "auto",
        })),
      );
    }
  } catch (err) {
    if (err instanceof AllergyConflictError) return fail(allergyRefusal);
    console.error("[nutrition] fill week failed", err);
    return fail(sorry);
  }
  refresh();
  return { ok: true, message };
}

/** Make a shopping list from a week's plan and open it. */
export async function createShoppingListAction(formData: FormData): Promise<ActionResult> {
  const parsed = z.object({ week: z.string() }).safeParse(Object.fromEntries(formData));
  if (!parsed.success || !isWeekStart(parsed.data.week)) return fail("Invalid request.");
  const { user } = await requireMember();
  let listId: string;
  try {
    const supabase = await createSupabaseServerClient();
    const [plan, recipes] = await Promise.all([getPlan(supabase, user.id, parsed.data.week), listRecipes(supabase)]);
    const byId = new Map(recipes.map((r) => [r.id, r]));
    const sources = (plan?.items ?? [])
      .map((i) => ({ servings: i.servings, recipe: byId.get(i.recipe_id) }))
      .filter((s): s is { servings: number; recipe: NonNullable<typeof s.recipe> } => s.recipe !== undefined);
    if (!plan || sources.length === 0) return fail("Add some meals to this week first.");
    listId = await createShoppingList(supabase, user.id, {
      title: `Week of ${formatDateKey(parsed.data.week)}`,
      mealPlanId: plan.id,
      lines: buildShoppingList(sources),
    });
  } catch (err) {
    console.error("[nutrition] create shopping list failed", err);
    return fail(sorry);
  }
  redirect(shoppingListPath(listId));
}

export async function createEmptyShoppingListAction(): Promise<ActionResult> {
  const { user, profile } = await requireMember();
  let listId: string;
  try {
    const supabase = await createSupabaseServerClient();
    listId = await createShoppingList(supabase, user.id, {
      title: `List from ${formatDateKey(localDateKey(new Date(), profile.timezone))}`,
      mealPlanId: null,
      lines: [],
    });
  } catch (err) {
    console.error("[nutrition] create shopping list failed", err);
    return fail(sorry);
  }
  redirect(shoppingListPath(listId));
}

export async function addShoppingItemAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = shoppingItemSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please add an item.", z.flattenError(parsed.error).fieldErrors);
  const { user } = await requireMember();
  try {
    const supabase = await createSupabaseServerClient();
    await addShoppingItem(supabase, user.id, parsed.data);
  } catch (err) {
    console.error("[nutrition] add item failed", err);
    return fail(sorry);
  }
  refresh();
  return { ok: true };
}

export async function setShoppingItemCheckedAction(formData: FormData): Promise<ActionResult> {
  const parsed = z.object({ id: z.uuid(), checked: z.enum(["true", "false"]) }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid request.");
  const { user } = await requireMember();
  try {
    const supabase = await createSupabaseServerClient();
    await setShoppingItemChecked(supabase, user.id, parsed.data.id, parsed.data.checked === "true");
  } catch (err) {
    console.error("[nutrition] tick item failed", err);
    return fail(sorry);
  }
  refresh();
  return { ok: true };
}

export async function deleteShoppingItemAction(formData: FormData): Promise<ActionResult> {
  const parsed = idSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid request.");
  const { user } = await requireMember();
  try {
    const supabase = await createSupabaseServerClient();
    await deleteShoppingItems(supabase, user.id, { id: parsed.data.id });
  } catch (err) {
    console.error("[nutrition] delete item failed", err);
    return fail(sorry);
  }
  refresh();
  return { ok: true };
}

export async function clearCheckedAction(formData: FormData): Promise<ActionResult> {
  const parsed = z.object({ listId: z.uuid() }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid request.");
  const { user } = await requireMember();
  try {
    const supabase = await createSupabaseServerClient();
    await deleteShoppingItems(supabase, user.id, { listId: parsed.data.listId, checked: true });
  } catch (err) {
    console.error("[nutrition] clear ticked failed", err);
    return fail(sorry);
  }
  refresh();
  return { ok: true, message: "Ticked items removed." };
}

export async function deleteShoppingListAction(formData: FormData): Promise<ActionResult> {
  const parsed = idSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid request.");
  const { user } = await requireMember();
  try {
    const supabase = await createSupabaseServerClient();
    await deleteShoppingList(supabase, user.id, parsed.data.id);
  } catch (err) {
    console.error("[nutrition] delete list failed", err);
    return fail(sorry);
  }
  redirect("/explore/nutrition/shopping");
}

export async function saveDiaryEntryAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = diaryEntrySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please check the details.", z.flattenError(parsed.error).fieldErrors);
  const { user, profile } = await requireMember();
  const today = localDateKey(new Date(), profile.timezone);
  if (parsed.data.entryDate > today || parsed.data.entryDate < addDays(today, -60)) {
    return fail("Choose a day within the last two months.", { entryDate: ["Choose a recent day"] });
  }
  try {
    const supabase = await createSupabaseServerClient();
    await addDiaryEntry(supabase, user.id, parsed.data);
  } catch (err) {
    console.error("[nutrition] diary save failed", err);
    return fail("We couldn’t save that. Please try again.");
  }
  refresh();
  return { ok: true, message: "Added to your food diary." };
}

export async function deleteDiaryEntryAction(formData: FormData): Promise<ActionResult> {
  const parsed = idSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid request.");
  const { user } = await requireMember();
  try {
    const supabase = await createSupabaseServerClient();
    await deleteDiaryEntry(supabase, user.id, parsed.data.id);
  } catch (err) {
    console.error("[nutrition] diary delete failed", err);
    return fail("We couldn’t delete that. Please try again.");
  }
  refresh();
  return { ok: true, message: "Entry deleted." };
}
