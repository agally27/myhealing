import { routes } from "@/lib/routes";

export const journeyNav = [
  { href: routes.journey, label: "Today" },
  { href: routes.journal, label: "Journal" },
  { href: routes.mood, label: "Mood" },
  { href: routes.sleep, label: "Sleep" },
  { href: routes.foodDiary, label: "Food" },
  { href: routes.progress, label: "Progress" },
  { href: routes.activities, label: "Activities" },
  { href: routes.saved, label: "Saved" },
] as const;
