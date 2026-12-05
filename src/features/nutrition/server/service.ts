import "server-only";
import type { SupabaseServerClient } from "@/server/db/server";
import type { DiaryEntryInput } from "../schemas";
import type { PlannedMeal } from "../planner";
import type { ShoppingLine } from "../shopping";

const RECIPE_FIELDS =
  "id, slug, title, summary, method, tips, servings, prep_minutes, cook_minutes, meal_types, suitable_for, allergens, credit, ingredients:recipe_ingredients(id, position, name, quantity, unit, note, aisle, allergens)";

export type Recipe = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  method: string;
  tips: string | null;
  servings: number;
  prep_minutes: number;
  cook_minutes: number;
  meal_types: string[];
  suitable_for: string[];
  allergens: string[];
  credit: string | null;
  ingredients: {
    id: string;
    position: number;
    name: string;
    quantity: number | null;
    unit: string | null;
    note: string | null;
    aisle: string;
    allergens: string[];
  }[];
};

const sortIngredients = (r: Recipe): Recipe => ({
  ...r,
  ingredients: [...r.ingredients].sort((a, b) => a.position - b.position),
});

/** The member's allergies and diets, used to keep unsafe food out of suggestions. */
export async function nutritionProfile(supabase: SupabaseServerClient, userId: string) {
  const { data, error } = await supabase
    .from("user_preferences")
    .select("allergies, dietary_preferences")
    .eq("user_id", userId)
    .single();
  if (error) throw new Error(`Failed to load preferences: ${error.message}`);
  return { allergies: data.allergies, diets: data.dietary_preferences };
}

export async function listRecipes(supabase: SupabaseServerClient): Promise<Recipe[]> {
  const { data, error } = await supabase.from("recipes").select(RECIPE_FIELDS).eq("status", "published").order("title");
  if (error) throw new Error(`Failed to load recipes: ${error.message}`);
  return (data as Recipe[]).map(sortIngredients);
}

export async function getRecipe(supabase: SupabaseServerClient, by: { slug: string } | { id: string }) {
  const query = supabase.from("recipes").select(RECIPE_FIELDS).eq("status", "published");
  const { data, error } = await ("slug" in by ? query.eq("slug", by.slug) : query.eq("id", by.id)).maybeSingle();
  if (error) throw new Error(`Failed to load recipe: ${error.message}`);
  return data ? sortIngredients(data as Recipe) : null;
}

export async function savedRecipeIds(supabase: SupabaseServerClient, userId: string) {
  const { data, error } = await supabase
    .from("favourites")
    .select("content_id")
    .eq("user_id", userId)
    .eq("content_type", "recipe");
  if (error) throw new Error(`Failed to load saved recipes: ${error.message}`);
  return new Set(data.map((f) => f.content_id));
}

export async function setRecipeSaved(supabase: SupabaseServerClient, userId: string, recipeId: string, saved: boolean) {
  const { error } = saved
    ? await supabase
        .from("favourites")
        .upsert(
          { user_id: userId, content_type: "recipe", content_id: recipeId },
          { onConflict: "user_id,content_type,content_id", ignoreDuplicates: true },
        )
    : await supabase
        .from("favourites")
        .delete()
        .eq("user_id", userId)
        .eq("content_type", "recipe")
        .eq("content_id", recipeId);
  if (error) throw new Error(`Failed to update saved recipe: ${error.message}`);
}

// ---------------------------------------------------------------------------
// Meal plans
// ---------------------------------------------------------------------------

export type PlanItem = {
  id: string;
  plan_date: string;
  meal: string;
  servings: number;
  source: string;
  recipe_id: string;
};

export async function getPlan(supabase: SupabaseServerClient, userId: string, weekStart: string) {
  const { data, error } = await supabase
    .from("meal_plans")
    .select("id, week_start, items:meal_plan_items(id, plan_date, meal, servings, source, recipe_id)")
    .eq("user_id", userId)
    .eq("week_start", weekStart)
    .maybeSingle();
  if (error) throw new Error(`Failed to load meal plan: ${error.message}`);
  return data as { id: string; week_start: string; items: PlanItem[] } | null;
}

export async function ensurePlan(supabase: SupabaseServerClient, userId: string, weekStart: string) {
  const { data, error } = await supabase
    .from("meal_plans")
    .upsert({ user_id: userId, week_start: weekStart }, { onConflict: "user_id,week_start" })
    .select("id")
    .single();
  if (error) throw new Error(`Failed to create meal plan: ${error.message}`);
  return data.id;
}

/** Thrown when the database refuses a recipe because of the member's allergies. */
export class AllergyConflictError extends Error {}

export async function addPlanItems(
  supabase: SupabaseServerClient,
  userId: string,
  planId: string,
  meals: (PlannedMeal & { servings: number; source: "manual" | "auto" | "ai" })[],
) {
  if (meals.length === 0) return;
  const { error } = await supabase.from("meal_plan_items").upsert(
    meals.map((m) => ({
      plan_id: planId,
      user_id: userId,
      plan_date: m.date,
      meal: m.meal,
      recipe_id: m.recipeId,
      servings: m.servings,
      source: m.source,
    })),
    { onConflict: "plan_id,plan_date,meal" },
  );
  if (error?.message.includes("meal_plan_allergy_conflict")) throw new AllergyConflictError(error.message);
  if (error) throw new Error(`Failed to add to meal plan: ${error.message}`);
}

export async function removePlanItem(supabase: SupabaseServerClient, userId: string, id: string) {
  const { error } = await supabase.from("meal_plan_items").delete().eq("user_id", userId).eq("id", id);
  if (error) throw new Error(`Failed to remove meal: ${error.message}`);
}

export async function clearPlan(supabase: SupabaseServerClient, userId: string, planId: string) {
  const { error } = await supabase.from("meal_plan_items").delete().eq("user_id", userId).eq("plan_id", planId);
  if (error) throw new Error(`Failed to clear meal plan: ${error.message}`);
}

// ---------------------------------------------------------------------------
// Shopping lists
// ---------------------------------------------------------------------------

export async function listShoppingLists(supabase: SupabaseServerClient, userId: string) {
  const { data, error } = await supabase
    .from("shopping_lists")
    .select("id, title, created_at, meal_plan_id, items:shopping_list_items(checked)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Failed to load shopping lists: ${error.message}`);
  return data.map(({ items, ...list }) => ({
    ...list,
    total: items.length,
    remaining: items.filter((i) => !i.checked).length,
  }));
}

export async function getShoppingList(supabase: SupabaseServerClient, userId: string, id: string) {
  const { data, error } = await supabase
    .from("shopping_lists")
    .select("id, title, created_at, items:shopping_list_items(id, name, quantity, unit, aisle, checked, position)")
    .eq("user_id", userId)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Failed to load shopping list: ${error.message}`);
  if (!data) return null;
  return { ...data, items: [...data.items].sort((a, b) => a.position - b.position) };
}

export async function createShoppingList(
  supabase: SupabaseServerClient,
  userId: string,
  list: { title: string; mealPlanId: string | null; lines: ShoppingLine[] },
) {
  const { data, error } = await supabase
    .from("shopping_lists")
    .insert({ user_id: userId, title: list.title, meal_plan_id: list.mealPlanId })
    .select("id")
    .single();
  if (error) throw new Error(`Failed to create shopping list: ${error.message}`);
  if (list.lines.length > 0) {
    const { error: itemsError } = await supabase.from("shopping_list_items").insert(
      list.lines.slice(0, 500).map((line, position) => ({
        list_id: data.id,
        user_id: userId,
        name: line.name,
        quantity: line.quantity,
        unit: line.unit,
        aisle: line.aisle,
        position,
      })),
    );
    if (itemsError) {
      await supabase.from("shopping_lists").delete().eq("id", data.id).eq("user_id", userId);
      throw new Error(`Failed to fill shopping list: ${itemsError.message}`);
    }
  }
  return data.id;
}

export async function addShoppingItem(
  supabase: SupabaseServerClient,
  userId: string,
  item: { listId: string; name: string; aisle: string },
) {
  const { count, error: countError } = await supabase
    .from("shopping_list_items")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("list_id", item.listId);
  if (countError) throw new Error(`Failed to add item: ${countError.message}`);
  const { error } = await supabase.from("shopping_list_items").insert({
    list_id: item.listId,
    user_id: userId,
    name: item.name,
    aisle: item.aisle,
    position: Math.min(count ?? 0, 500),
  });
  if (error) throw new Error(`Failed to add item: ${error.message}`);
}

export async function setShoppingItemChecked(
  supabase: SupabaseServerClient,
  userId: string,
  id: string,
  checked: boolean,
) {
  const { error } = await supabase.from("shopping_list_items").update({ checked }).eq("user_id", userId).eq("id", id);
  if (error) throw new Error(`Failed to update item: ${error.message}`);
}

export async function deleteShoppingItems(
  supabase: SupabaseServerClient,
  userId: string,
  filter: { id: string } | { listId: string; checked: true },
) {
  let query = supabase.from("shopping_list_items").delete().eq("user_id", userId);
  query = "id" in filter ? query.eq("id", filter.id) : query.eq("list_id", filter.listId).eq("checked", true);
  const { error } = await query;
  if (error) throw new Error(`Failed to remove items: ${error.message}`);
}

export async function deleteShoppingList(supabase: SupabaseServerClient, userId: string, id: string) {
  const { error } = await supabase.from("shopping_lists").delete().eq("user_id", userId).eq("id", id);
  if (error) throw new Error(`Failed to delete shopping list: ${error.message}`);
}

// ---------------------------------------------------------------------------
// Food diary
// ---------------------------------------------------------------------------

export async function listDiarySince(supabase: SupabaseServerClient, userId: string, fromDate: string) {
  const { data, error } = await supabase
    .from("food_diary_entries")
    .select(
      "id, entry_date, meal, description, recipe_id, hunger_before, energy_after, comfort_after, notes, created_at",
    )
    .eq("user_id", userId)
    .gte("entry_date", fromDate)
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Failed to load food diary: ${error.message}`);
  return data;
}

export async function addDiaryEntry(supabase: SupabaseServerClient, userId: string, entry: DiaryEntryInput) {
  const { error } = await supabase.from("food_diary_entries").insert({
    user_id: userId,
    entry_date: entry.entryDate,
    meal: entry.meal,
    description: entry.description,
    recipe_id: entry.recipeId ?? null,
    hunger_before: entry.hungerBefore ?? null,
    energy_after: entry.energyAfter ?? null,
    comfort_after: entry.comfortAfter ?? null,
    notes: entry.notes ?? null,
  });
  if (error) throw new Error(`Failed to save food diary entry: ${error.message}`);
}

export async function deleteDiaryEntry(supabase: SupabaseServerClient, userId: string, id: string) {
  const { error } = await supabase.from("food_diary_entries").delete().eq("user_id", userId).eq("id", id);
  if (error) throw new Error(`Failed to delete food diary entry: ${error.message}`);
}
