import { NotebookPen, UtensilsCrossed } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { allergyConflicts, suitsDiets } from "@/features/nutrition/allergy";
import { RecipeCard } from "@/features/nutrition/components/recipe-card";
import { mealLabels, mealTypes, type MealType } from "@/features/nutrition/options";
import { listRecipes, nutritionProfile, savedRecipeIds } from "@/features/nutrition/server/service";
import { allergenOptions, dietaryOptions } from "@/features/preferences/options";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Recipes" };

export default function RecipesPage({ searchParams }: PageProps<"/explore/nutrition">) {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Nutrition"
        title="Recipes"
        description="Simple, nourishing food. Filtered for your allergies and diet, which you can change in your preferences."
      />
      <Suspense fallback={<PageSkeleton />}>
        <Recipes searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const allergenLabel = new Map<string, string>(allergenOptions.map((o) => [o.value, o.label]));
const dietLabel = new Map<string, string>(dietaryOptions.map((o) => [o.value, o.label]));

function filterHref(meal: string | null, all: boolean) {
  const params = new URLSearchParams();
  if (meal) params.set("meal", meal);
  if (all) params.set("all", "1");
  const query = params.toString();
  return query ? `${routes.nutrition}?${query}` : routes.nutrition;
}

async function Recipes({ searchParams }: Pick<PageProps<"/explore/nutrition">, "searchParams">) {
  const params = await searchParams;
  const meal =
    typeof params.meal === "string" && (mealTypes as readonly string[]).includes(params.meal)
      ? (params.meal as MealType)
      : null;
  const showAll = params.all === "1";
  const { user } = await requireMember();
  const supabase = await createSupabaseServerClient();
  const [recipes, member, saved] = await Promise.all([
    listRecipes(supabase),
    nutritionProfile(supabase, user.id),
    savedRecipeIds(supabase, user.id),
  ]);

  const checked = recipes
    .filter((r) => !meal || r.meal_types.includes(meal))
    .map((r) => ({ recipe: r, conflicts: allergyConflicts(r, member.allergies), suits: suitsDiets(r, member.diets) }));
  const suitable = checked.filter((c) => c.conflicts.length === 0 && c.suits);
  const hidden = checked.length - suitable.length;
  const shown = showAll ? checked : suitable;
  const personalised = member.allergies.length > 0 || member.diets.length > 0;

  return (
    <div className="space-y-6">
      <Link
        href={routes.foodDiary}
        className="flex items-center gap-3 rounded-(--radius) border border-border bg-card p-4 text-sm transition-colors hover:bg-muted"
      >
        <NotebookPen className="size-5 shrink-0 text-primary" aria-hidden="true" />
        <span>
          <span className="font-semibold">Food diary</span>
          <span className="text-muted-foreground"> · notice how food makes you feel, without counting calories</span>
        </span>
      </Link>

      {personalised ? (
        <p className="text-sm text-muted-foreground" data-testid="nutrition-profile">
          Filtering for{" "}
          {[
            ...member.diets.map((d) => dietLabel.get(d) ?? d),
            ...member.allergies.map((a) => `no ${(allergenLabel.get(a) ?? a).toLowerCase()}`),
          ].join(", ")}
          .{" "}
          <Link href={routes.profilePreferences} className="font-semibold text-primary hover:underline">
            Change
          </Link>
        </p>
      ) : null}

      <nav aria-label="Filter by meal" className="flex flex-wrap gap-2">
        {[null, ...mealTypes].map((m) => (
          <Link
            key={m ?? "all"}
            href={filterHref(m, showAll)}
            aria-current={meal === m ? "page" : undefined}
            className={cn(
              "rounded-full border border-border px-3.5 py-1.5 text-sm font-semibold transition-colors hover:border-primary/50",
              meal === m && "border-primary bg-accent text-accent-foreground",
            )}
          >
            {m ? mealLabels[m] : "All"}
          </Link>
        ))}
      </nav>

      {recipes.length === 0 ? (
        <EmptyState
          icon={UtensilsCrossed}
          title="Recipes are on their way"
          description="Our team is writing and checking recipes, including every allergen. They’ll appear here once reviewed."
        />
      ) : shown.length === 0 ? (
        <EmptyState
          icon={UtensilsCrossed}
          title="No suitable recipes here yet"
          description="Try another meal, or check back soon as new recipes are added."
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map(({ recipe, conflicts }) => (
            <RecipeCard key={recipe.id} recipe={recipe} saved={saved.has(recipe.id)} conflicts={conflicts} />
          ))}
        </ul>
      )}

      {hidden > 0 ? (
        <p className="text-sm text-muted-foreground">
          {showAll
            ? `Showing everything, including ${hidden} ${hidden === 1 ? "recipe" : "recipes"} that don’t suit your allergies or diet. `
            : `${hidden} ${hidden === 1 ? "recipe is" : "recipes are"} hidden because ${hidden === 1 ? "it doesn’t" : "they don’t"} suit your allergies or diet. `}
          <Link href={filterHref(meal, !showAll)} className="font-semibold text-primary hover:underline">
            {showAll ? "Hide them" : "Show them anyway"}
          </Link>
        </p>
      ) : null}
      <p className="text-xs text-muted-foreground">
        Allergen information is checked by our team, but products vary: always read the labels on what you buy. This is
        general wellbeing information, not dietary or medical advice.
      </p>
    </div>
  );
}
