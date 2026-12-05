import { ChevronLeft, ChevronRight, TriangleAlert, UtensilsCrossed } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { allergyConflicts } from "@/features/nutrition/allergy";
import { FillWeekForm, RemoveMealButton, WeekActions } from "@/features/nutrition/components/plan-controls";
import { SlotPicker } from "@/features/nutrition/components/slot-picker";
import { mealLabels, mealTypes, totalMinutes } from "@/features/nutrition/options";
import { eligibleRecipes, isWeekStart, mondayOf, weekDates } from "@/features/nutrition/planner";
import { getPlan, listRecipes, nutritionProfile } from "@/features/nutrition/server/service";
import { addDays, formatDateKey, localDateKey } from "@/lib/dates";
import { plannerWeekPath, recipePath, routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { requireMember } from "@/server/auth/session";
import { aiStatus } from "@/server/ai/provider";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Meal planner" };

export default function PlannerPage({ searchParams }: PageProps<"/explore/nutrition/planner">) {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Nutrition"
        title="Meal planner"
        description="Plan the week ahead, then turn it into a shopping list."
      />
      <Suspense fallback={<PageSkeleton />}>
        <Planner searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Planner({ searchParams }: Pick<PageProps<"/explore/nutrition/planner">, "searchParams">) {
  const params = await searchParams;
  const { user, profile } = await requireMember();
  const today = localDateKey(new Date(), profile.timezone);
  const thisWeek = mondayOf(today);
  const requested = typeof params.week === "string" && isWeekStart(params.week) ? params.week : thisWeek;
  const week = requested < addDays(thisWeek, -7) || requested > addDays(thisWeek, 364) ? thisWeek : requested;

  const supabase = await createSupabaseServerClient();
  const [recipes, member, plan] = await Promise.all([
    listRecipes(supabase),
    nutritionProfile(supabase, user.id),
    getPlan(supabase, user.id, week),
  ]);
  const byId = new Map(recipes.map((r) => [r.id, r]));
  const eligible = eligibleRecipes(recipes, member);
  const items = plan?.items ?? [];
  const bySlot = new Map(items.map((i) => [`${i.plan_date}|${i.meal}`, i]));
  const dates = weekDates(week);
  const ai = aiStatus().available;

  if (recipes.length === 0) {
    return (
      <EmptyState
        icon={UtensilsCrossed}
        title="Recipes are on their way"
        description="The planner uses our reviewed recipe library, which is being prepared. Check back soon."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <Button asChild variant="ghost" size="icon" aria-label="Previous week">
            <Link href={plannerWeekPath(addDays(week, -7))}>
              <ChevronLeft aria-hidden="true" />
            </Link>
          </Button>
          <h2 className="px-1 font-heading text-xl" aria-live="polite">
            {week === thisWeek ? "This week" : `Week of ${formatDateKey(week)}`}
          </h2>
          <Button asChild variant="ghost" size="icon" aria-label="Next week">
            <Link href={plannerWeekPath(addDays(week, 7))}>
              <ChevronRight aria-hidden="true" />
            </Link>
          </Button>
          {week !== thisWeek ? (
            <Button asChild variant="link" size="sm">
              <Link href={routes.mealPlanner}>Back to this week</Link>
            </Button>
          ) : null}
        </div>
        <WeekActions week={week} hasMeals={items.length > 0} />
      </div>

      {eligible.length === 0 ? (
        <p className="rounded-(--radius) border border-border bg-muted p-4 text-sm">
          None of the recipes in the library suit your allergies and diet yet, so there’s nothing to plan with. New
          recipes are added regularly.
        </p>
      ) : null}

      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Days of the week">
        {dates.map((date) => {
          const dayLabel = formatDateKey(date);
          return (
            <li
              key={date}
              className={cn(
                "rounded-(--radius) border border-border bg-card p-4",
                date === today && "border-primary ring-1 ring-primary/30",
              )}
              aria-current={date === today ? "date" : undefined}
              data-testid={`plan-day-${date}`}
            >
              <h3 className="mb-2 font-semibold">
                {dayLabel}
                {date === today ? <span className="text-sm font-normal text-muted-foreground"> · today</span> : null}
              </h3>
              <dl className="divide-y divide-border">
                {mealTypes.map((meal) => {
                  const item = bySlot.get(`${date}|${meal}`);
                  const recipe = item ? byId.get(item.recipe_id) : undefined;
                  const conflict = recipe ? allergyConflicts(recipe, member.allergies).length > 0 : false;
                  return (
                    <div key={meal} className="flex min-h-11 items-center gap-2 py-1.5">
                      <dt className="w-20 shrink-0 text-xs font-semibold text-muted-foreground uppercase">
                        {mealLabels[meal]}
                      </dt>
                      <dd className="flex min-w-0 flex-1 items-center justify-between gap-2">
                        {item ? (
                          <>
                            <span className="min-w-0 text-sm">
                              {recipe ? (
                                <Link href={recipePath(recipe.slug)} className="font-semibold hover:underline">
                                  {recipe.title}
                                </Link>
                              ) : (
                                <span className="text-muted-foreground">Recipe no longer available</span>
                              )}
                              {conflict ? (
                                <span className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-destructive">
                                  <TriangleAlert className="size-3.5" aria-hidden="true" /> Conflicts with your
                                  allergies
                                </span>
                              ) : null}
                            </span>
                            <RemoveMealButton id={item.id} title={recipe?.title ?? "this meal"} />
                          </>
                        ) : (
                          <SlotPicker
                            date={date}
                            dayLabel={dayLabel}
                            meal={meal}
                            options={eligible
                              .filter((r) => r.meal_types.includes(meal))
                              .map((r) => ({
                                id: r.id,
                                title: r.title,
                                minutes: totalMinutes(r),
                                servings: r.servings,
                              }))}
                          />
                        )}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </li>
          );
        })}
      </ul>

      {eligible.length > 0 ? (
        <Card aria-labelledby="fill-title">
          <CardHeader>
            <CardTitle id="fill-title">Fill the empty slots</CardTitle>
            <CardDescription>
              We choose from recipes that suit your allergies and diet, with variety and quicker meals on weekdays. You
              can swap anything afterwards.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FillWeekForm week={week} aiAvailable={ai} />
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
