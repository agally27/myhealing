/** Activity catalogue vocabulary shared by the engine, pages and editors. */
export const activityCategories = [
  { value: "breathing", label: "Breathing" },
  { value: "meditation", label: "Meditation" },
  { value: "yoga", label: "Yoga" },
  { value: "movement", label: "Movement" },
  { value: "journaling", label: "Journaling" },
  { value: "nutrition", label: "Nutrition" },
  { value: "hydration", label: "Hydration" },
  { value: "nature", label: "Nature" },
  { value: "relaxation", label: "Relaxation" },
  { value: "growth", label: "Personal growth" },
] as const;

export type ActivityCategory = (typeof activityCategories)[number]["value"];
export type Energy = "low" | "medium" | "high";
export type BestTime = "morning" | "midday" | "evening" | "any";

export function categoryLabel(value: string) {
  return activityCategories.find((c) => c.value === value)?.label ?? value;
}

export const energyLabels: Record<Energy, string> = {
  low: "Gentle",
  medium: "Moderate",
  high: "Energising",
};
