import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { allergenLabel, allergyConflicts, suitsDiets } from "@/features/nutrition/allergy";
import { AddToPlanForm } from "@/features/nutrition/components/add-to-plan-form";
import { AllergyWarning, DietBadges, RecipeTime } from "@/features/nutrition/components/recipe-badges";
import { SaveRecipeButton } from "@/features/nutrition/components/save-recipe-button";
import { mealLabels, type MealType } from "@/features/nutrition/options";
import { getRecipe, nutritionProfile, savedRecipeIds } from "@/features/nutrition/server/service";
import { formatQuantity } from "@/features/nutrition/shopping";
import { instructionSteps } from "@/features/studios/timer";
import { localDateKey } from "@/lib/dates";
import { routes } from "@/lib/routes";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Recipe" };

export default function RecipePage({ params }: PageProps<"/explore/nutrition/recipes/[slug]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <RecipeDetail params={params} />
    </Suspense>
  );
}

async function RecipeDetail({ params }: Pick<PageProps<"/explore/nutrition/recipes/[slug]">, "params">) {
  const { slug } = await params;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) notFound();
  const { user, profile } = await requireMember();
  const supabase = await createSupabaseServerClient();
  const [recipe, member, saved] = await Promise.all([
    getRecipe(supabase, { slug }),
    nutritionProfile(supabase, user.id),
    savedRecipeIds(supabase, user.id),
  ]);
  if (!recipe) notFound();
  const conflicts = allergyConflicts(recipe, member.allergies);
  const unsuitableDiet = conflicts.length === 0 && !suitsDiets(recipe, member.diets);
  const today = localDateKey(new Date(), profile.timezone);
  const steps = instructionSteps(recipe.method);
  const firstMeal = recipe.meal_types[0] ?? "lunch";

  return (
    <article className="space-y-6">
      <PageHeader
        eyebrow={`Serves ${recipe.servings} · ${recipe.meal_types.map((m) => mealLabels[m as MealType] ?? m).join(", ")}`}
        title={recipe.title}
        description={recipe.summary}
        actions={<SaveRecipeButton recipeId={recipe.id} title={recipe.title} saved={saved.has(recipe.id)} />}
      />
      <div className="flex flex-wrap items-center gap-3">
        <RecipeTime recipe={recipe} />
        <span className="text-sm text-muted-foreground">
          {recipe.prep_minutes} min prep · {recipe.cook_minutes} min cooking
        </span>
        <DietBadges diets={recipe.suitable_for} />
      </div>
      <AllergyWarning conflicts={conflicts} />
      {unsuitableDiet ? (
        <p className="rounded-(--radius) border border-border bg-muted p-4 text-sm">
          This recipe isn’t labelled as suitable for your diet, so it won’t be suggested to you.
        </p>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-2" aria-labelledby="ingredients-title">
          <CardHeader>
            <CardTitle id="ingredients-title">Ingredients</CardTitle>
            <CardDescription>
              Contains:{" "}
              {recipe.allergens.length
                ? recipe.allergens.map((a) => allergenLabel(a).toLowerCase()).join(", ")
                : "none of the 14 main allergens"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {recipe.ingredients.map((i) => {
                const amount = formatQuantity(i.quantity, i.unit);
                return (
                  <li key={i.id} className="flex gap-2">
                    <span className="min-w-16 font-semibold">{amount || "—"}</span>
                    <span>
                      {i.name}
                      {i.note ? <span className="text-muted-foreground">, {i.note}</span> : null}
                    </span>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
        <Card className="lg:col-span-3" aria-labelledby="method-title">
          <CardHeader>
            <CardTitle id="method-title">Method</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <ol className="space-y-3">
              {steps.map((step, i) => (
                <li key={i} className="flex gap-3">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            {recipe.tips ? <p className="rounded-(--radius) bg-muted p-4 text-sm">{recipe.tips}</p> : null}
            {recipe.credit ? <p className="text-xs text-muted-foreground">{recipe.credit}</p> : null}
          </CardContent>
        </Card>
      </div>

      {conflicts.length === 0 ? (
        <Card aria-labelledby="plan-title">
          <CardHeader>
            <CardTitle id="plan-title">Plan it</CardTitle>
            <CardDescription>
              Add it to your meal plan, or note it in your food diary once you’ve eaten.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <AddToPlanForm
              recipeId={recipe.id}
              mealTypes={recipe.meal_types as MealType[]}
              defaultServings={recipe.servings}
              today={today}
            />
            <Button asChild variant="outline">
              <Link href={`${routes.foodDiary}?recipe=${recipe.slug}&meal=${firstMeal}`}>Log it in my food diary</Link>
            </Button>
          </CardContent>
        </Card>
      ) : null}
      <p className="text-xs text-muted-foreground">
        Allergens are checked by our team, but brands vary: always read the labels on what you buy.
      </p>
    </article>
  );
}
