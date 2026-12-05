import { TriangleAlert, UtensilsCrossed } from "lucide-react";
import Link from "next/link";
import { recipePath } from "@/lib/routes";
import type { AllergyConflict } from "../allergy";
import { mealLabels, type MealType } from "../options";
import type { Recipe } from "../server/service";
import { DietBadges, RecipeTime } from "./recipe-badges";
import { SaveRecipeButton } from "./save-recipe-button";

export function RecipeCard({
  recipe,
  saved,
  conflicts,
}: {
  recipe: Recipe;
  saved: boolean;
  conflicts: AllergyConflict[];
}) {
  return (
    <li className="flex flex-col gap-3 rounded-(--radius) border border-border bg-card p-5">
      <div className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
          <UtensilsCrossed className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="leading-snug font-semibold">
            <Link href={recipePath(recipe.slug)} className="hover:underline">
              {recipe.title}
            </Link>
          </h3>
          <p className="text-sm text-muted-foreground">{recipe.summary}</p>
        </div>
        <SaveRecipeButton recipeId={recipe.id} title={recipe.title} saved={saved} />
      </div>
      {conflicts.length > 0 ? (
        <p className="flex items-center gap-1.5 text-sm font-semibold text-destructive">
          <TriangleAlert className="size-4" aria-hidden="true" /> Not suitable for your allergies
        </p>
      ) : null}
      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2">
        <RecipeTime recipe={recipe} />
        <span className="text-sm text-muted-foreground">
          {recipe.meal_types.map((m) => mealLabels[m as MealType] ?? m).join(" · ")}
        </span>
      </div>
      <DietBadges diets={recipe.suitable_for} />
    </li>
  );
}
