import { NotebookPen } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DiaryDeleteButton } from "@/features/nutrition/components/diary-delete-button";
import { DiaryForm } from "@/features/nutrition/components/diary-form";
import {
  comfortScale,
  diaryMeals,
  energyScale,
  hungerScale,
  mealLabels,
  type DiaryMeal,
} from "@/features/nutrition/options";
import { getRecipe, listDiarySince } from "@/features/nutrition/server/service";
import { addDays, formatDateKey, localDateKey } from "@/lib/dates";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Food diary" };

export default function FoodDiaryPage({ searchParams }: PageProps<"/journey/food">) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Food diary"
        description="A gentle record of what you eat and how it leaves you feeling. No calories, no judgement."
      />
      <Suspense fallback={<PageSkeleton />}>
        <FoodDiary searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const scaleLabel = (scale: { value: string; label: string }[], value: number | null) =>
  value == null ? null : (scale.find((s) => s.value === String(value))?.label ?? null);

const average = (values: (number | null)[]) => {
  const known = values.filter((v): v is number => v != null);
  return known.length ? known.reduce((a, b) => a + b, 0) / known.length : null;
};

async function FoodDiary({ searchParams }: Pick<PageProps<"/journey/food">, "searchParams">) {
  const params = await searchParams;
  const { user, profile } = await requireMember();
  const today = localDateKey(new Date(), profile.timezone);
  const supabase = await createSupabaseServerClient();
  const slug =
    typeof params.recipe === "string" && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(params.recipe) ? params.recipe : null;
  const [entries, recipe] = await Promise.all([
    listDiarySince(supabase, user.id, addDays(today, -13)),
    slug ? getRecipe(supabase, { slug }) : Promise.resolve(null),
  ]);
  const meal =
    typeof params.meal === "string" && (diaryMeals as readonly string[]).includes(params.meal) ? params.meal : "";

  const week = entries.filter((e) => e.entry_date >= addDays(today, -6));
  const energy = average(week.map((e) => e.energy_after));
  const comfort = average(week.map((e) => e.comfort_after));
  const days = Array.from(new Set(entries.map((e) => e.entry_date)));

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <Card className="lg:col-span-2" aria-labelledby="log-food-title">
        <CardHeader>
          <CardTitle id="log-food-title">Add to your diary</CardTitle>
          <CardDescription>Notice what you eat and how you feel. Only you can see this.</CardDescription>
        </CardHeader>
        <CardContent>
          <DiaryForm
            today={today}
            minDate={addDays(today, -60)}
            recipe={recipe ? { id: recipe.id, title: recipe.title, meal } : null}
          />
        </CardContent>
      </Card>
      <div className="space-y-5 lg:col-span-3">
        <Card aria-labelledby="diary-week-title">
          <CardHeader>
            <CardTitle id="diary-week-title">Last 7 days</CardTitle>
            <CardDescription data-testid="diary-summary">
              {week.length === 0
                ? "Your entries will appear here."
                : [
                    `${week.length} ${week.length === 1 ? "entry" : "entries"}`,
                    energy != null
                      ? `energy afterwards usually ${scaleLabel(energyScale, Math.round(energy))!.toLowerCase()}`
                      : null,
                    comfort != null
                      ? `body usually felt ${scaleLabel(comfortScale, Math.round(comfort))!.toLowerCase()}`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
            </CardDescription>
          </CardHeader>
        </Card>
        {entries.length === 0 ? (
          <EmptyState
            icon={NotebookPen}
            title="Nothing logged yet"
            description="Over time, you may notice which meals leave you energised or settled."
          />
        ) : (
          <div className="space-y-4">
            {days.map((day) => (
              <section key={day} aria-labelledby={`day-${day}`} className="space-y-2">
                <h2 id={`day-${day}`} className="text-sm font-semibold text-muted-foreground">
                  {day === today ? "Today" : formatDateKey(day)}
                </h2>
                <ul className="divide-y divide-border rounded-(--radius) border border-border bg-card">
                  {entries
                    .filter((e) => e.entry_date === day)
                    .map((e) => {
                      const feelings = [
                        scaleLabel(hungerScale, e.hunger_before) &&
                          `Before: ${scaleLabel(hungerScale, e.hunger_before)!.toLowerCase()}`,
                        scaleLabel(energyScale, e.energy_after) &&
                          `Energy: ${scaleLabel(energyScale, e.energy_after)!.toLowerCase()}`,
                        scaleLabel(comfortScale, e.comfort_after) &&
                          `Body: ${scaleLabel(comfortScale, e.comfort_after)!.toLowerCase()}`,
                      ].filter(Boolean);
                      return (
                        <li key={e.id} className="flex gap-3 px-4 py-3">
                          <div className="min-w-0 flex-1 space-y-1">
                            <p className="text-xs font-semibold text-muted-foreground uppercase">
                              {mealLabels[e.meal as DiaryMeal]}
                            </p>
                            <p className="whitespace-pre-wrap">{e.description}</p>
                            {feelings.length ? (
                              <p className="text-sm text-muted-foreground">{feelings.join(" · ")}</p>
                            ) : null}
                            {e.notes ? <p className="text-sm text-muted-foreground italic">{e.notes}</p> : null}
                          </div>
                          <DiaryDeleteButton
                            id={e.id}
                            label={`${mealLabels[e.meal as DiaryMeal].toLowerCase()} entry`}
                          />
                        </li>
                      );
                    })}
                </ul>
              </section>
            ))}
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          If food or eating feels difficult, you don’t have to manage alone. Beat, the UK’s eating disorder charity
          (beateatingdisorders.org.uk), offers support, and your GP can help too.
        </p>
      </div>
    </div>
  );
}
