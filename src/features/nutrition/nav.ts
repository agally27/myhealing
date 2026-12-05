import { CalendarDays, NotebookPen, ShoppingBasket, UtensilsCrossed } from "lucide-react";
import { routes } from "@/lib/routes";

export const nutritionNav = [
  { href: routes.nutrition, label: "Recipes" },
  { href: routes.mealPlanner, label: "Meal planner" },
  { href: routes.shoppingLists, label: "Shopping lists" },
] as const;

export const nutritionCards = [
  {
    href: routes.nutrition,
    title: "Recipes",
    description: "Simple, nourishing recipes filtered for your allergies and diet.",
    icon: UtensilsCrossed,
  },
  {
    href: routes.mealPlanner,
    title: "Meal planner",
    description: "Plan your week, by hand or with help.",
    icon: CalendarDays,
  },
  {
    href: routes.shoppingLists,
    title: "Shopping lists",
    description: "Made from your plan and grouped by aisle.",
    icon: ShoppingBasket,
  },
  {
    href: routes.foodDiary,
    title: "Food diary",
    description: "Notice how food leaves you feeling. No calorie counting.",
    icon: NotebookPen,
  },
] as const;
