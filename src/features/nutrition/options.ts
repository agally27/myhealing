import type { Option } from "@/features/preferences/options";

export const mealTypes = ["breakfast", "lunch", "dinner", "snack"] as const;
export type MealType = (typeof mealTypes)[number];

export const mealLabels: Record<MealType | "drink", string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snack: "Snack",
  drink: "Drink",
};

export const diaryMeals = ["breakfast", "lunch", "dinner", "snack", "drink"] as const;
export type DiaryMeal = (typeof diaryMeals)[number];

export const aisles = [
  "produce",
  "bakery",
  "dairy-eggs",
  "meat-fish",
  "tins-jars",
  "dry-goods",
  "herbs-spices",
  "frozen",
  "other",
] as const;
export type Aisle = (typeof aisles)[number];

export const aisleLabels: Record<Aisle, string> = {
  produce: "Fruit & veg",
  bakery: "Bakery",
  "dairy-eggs": "Dairy, eggs & chilled",
  "meat-fish": "Meat & fish",
  "tins-jars": "Tins, jars & oils",
  "dry-goods": "Pasta, rice & grains",
  "herbs-spices": "Herbs & spices",
  frozen: "Frozen",
  other: "Other",
};

/** 1–5 scales for the mindful food diary. Labels only at the ends and middle. */
export const hungerScale: Option[] = [
  { value: "1", label: "Not hungry" },
  { value: "2", label: "A little" },
  { value: "3", label: "Hungry" },
  { value: "4", label: "Very" },
  { value: "5", label: "Ravenous" },
];
export const energyScale: Option[] = [
  { value: "1", label: "Drained" },
  { value: "2", label: "Low" },
  { value: "3", label: "Steady" },
  { value: "4", label: "Good" },
  { value: "5", label: "Energised" },
];
export const comfortScale: Option[] = [
  { value: "1", label: "Uncomfortable" },
  { value: "2", label: "Unsettled" },
  { value: "3", label: "Fine" },
  { value: "4", label: "Comfortable" },
  { value: "5", label: "Very comfortable" },
];

export const totalMinutes = (r: { prep_minutes: number; cook_minutes: number }) => r.prep_minutes + r.cook_minutes;
