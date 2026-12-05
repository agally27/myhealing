import { z } from "zod";
import { aisles, diaryMeals, mealTypes } from "./options";

const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date");
const optionalScale = z.preprocess(
  (v) => (v === "" || v == null ? undefined : v),
  z.coerce.number().int().min(1).max(5).optional(),
);
const optionalText = (max: number) =>
  z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
    z.string().trim().max(max).optional(),
  );

export const diaryEntrySchema = z.object({
  entryDate: dateKey,
  meal: z.enum(diaryMeals, "Choose a meal"),
  description: z.string().trim().min(1, "Say briefly what you ate or drank").max(500),
  recipeId: z.preprocess((v) => (v === "" ? undefined : v), z.uuid().optional()),
  hungerBefore: optionalScale,
  energyAfter: optionalScale,
  comfortAfter: optionalScale,
  notes: optionalText(1000),
});
export type DiaryEntryInput = z.infer<typeof diaryEntrySchema>;

export const planItemSchema = z.object({
  recipeId: z.uuid(),
  date: dateKey,
  meal: z.enum(mealTypes),
  servings: z.coerce.number().int().min(1).max(12).default(2),
});

export const fillWeekSchema = z.object({
  week: dateKey,
  meals: z.array(z.enum(mealTypes)).min(1, "Choose at least one meal"),
  note: optionalText(300),
});

export const shoppingItemSchema = z.object({
  listId: z.uuid(),
  name: z.string().trim().min(1, "Add an item").max(120),
  aisle: z.enum(aisles).default("other"),
});

export const idSchema = z.object({ id: z.uuid() });
