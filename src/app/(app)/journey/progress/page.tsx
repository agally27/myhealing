import { Activity, BookHeart, CalendarCheck, Clock, Droplets, Moon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { TrendChart } from "@/components/charts/trend-chart";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { listCheckinsSince } from "@/features/checkins/server/service";
import { listGoals } from "@/features/goals/server/service";
import { HYDRATION_GUIDE } from "@/features/hydration/guidance";
import { listHydrationSince } from "@/features/hydration/server/service";
import { countEntriesSince } from "@/features/journal/server/service";
import { categoryLabel } from "@/features/journey/catalogue";
import { listCompletionsSince } from "@/features/journey/server/service";
import { RangeTabs } from "@/features/progress/components/range-tabs";
import { RANGES, currentStreak, parseRange, summariseActivity } from "@/features/progress/summaries";
import { listSleepSince } from "@/features/sleep/server/service";
import { formatDuration } from "@/features/sleep/summary";
import { addDays, formatDateKey, lastNDays, localDateKey, weekdayShort } from "@/lib/dates";
import { routes } from "@/lib/routes";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Progress" };

export default function ProgressPage({ searchParams }: PageProps<"/journey/progress">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Progress searchParams={searchParams} />
    </Suspense>
  );
}

async function Progress({ searchParams }: Pick<PageProps<"/journey/progress">, "searchParams">) {
  const range = parseRange((await searchParams).range);
  const { user, profile } = await requireMember();
  const today = localDateKey(new Date(), profile.timezone);
  const days = lastNDays(today, RANGES[range]);
  const from = days[0];
  const supabase = await createSupabaseServerClient();
  const [completions, checkins, journalDates, sleep, hydration, goals] = await Promise.all([
    listCompletionsSince(supabase, user.id, addDays(today, -90)),
    listCheckinsSince(supabase, user.id, from),
    countEntriesSince(supabase, user.id, from),
    listSleepSince(supabase, user.id, from),
    listHydrationSince(supabase, user.id, from),
    listGoals(supabase, user.id, ["completed"]),
  ]);

  const activity = summariseActivity(completions, days);
  const practiceStreak = currentStreak(
    completions.map((c) => c.completed_on),
    today,
    addDays,
  );
  const sleepDurations = sleep.map((s) => s.duration_minutes).filter((d): d is number => d != null);
  const avgSleep = sleepDurations.length ? sleepDurations.reduce((a, b) => a + b, 0) / sleepDurations.length : null;
  const waterDays = hydration.filter((h) => h.glasses >= HYDRATION_GUIDE.min).length;
  const goalsAchieved = goals.filter((g) => g.completed_at && g.completed_at.slice(0, 10) >= from).length;
  const labelEvery = days.length <= 7 ? 1 : 5;

  const tiles = [
    { label: "Activities completed", value: String(activity.total), icon: Activity },
    { label: "Minutes of practice", value: String(activity.minutes), icon: Clock },
    { label: "Days checked in", value: `${checkins.length} of ${days.length}`, icon: CalendarCheck },
    { label: "Journal entries", value: String(journalDates.length), icon: BookHeart },
    { label: "Average sleep", value: avgSleep === null ? "—" : formatDuration(avgSleep), icon: Moon },
    { label: `Days with ${HYDRATION_GUIDE.min}+ glasses`, value: String(waterDays), icon: Droplets },
  ];

  const reflections: string[] = [];
  if (activity.activeDays > 0)
    reflections.push(`You made time for yourself on ${activity.activeDays} of the last ${days.length} days.`);
  if (practiceStreak >= 2) reflections.push(`You've practised ${practiceStreak} days in a row. Lovely consistency.`);
  if (activity.categories[0])
    reflections.push(`Most of your practice was ${categoryLabel(activity.categories[0][0]).toLowerCase()}.`);
  if (goalsAchieved > 0)
    reflections.push(`You achieved ${goalsAchieved} ${goalsAchieved === 1 ? "goal" : "goals"} in this period.`);
  const maxPerDay = Math.max(4, ...activity.perDay);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Your progress"
        description="Celebrate what you've done. Progress here is about care, not perfection."
        actions={<RangeTabs base={routes.progress} current={range} ranges={["week", "month"]} />}
      />
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {tiles.map((t) => (
          <div key={t.label} className="flex items-start gap-3 rounded-2xl bg-card p-4 shadow-soft">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <t.icon className="size-4" aria-hidden="true" />
            </span>
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">{t.label}</dt>
              <dd className="font-heading text-2xl">{t.value}</dd>
            </div>
          </div>
        ))}
      </dl>
      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3" aria-labelledby="activity-trend-title">
          <CardHeader>
            <CardTitle id="activity-trend-title">Activities each day</CardTitle>
            <CardDescription>Completed activities from your daily plan.</CardDescription>
          </CardHeader>
          <CardContent>
            {activity.total === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nothing completed in this period yet.{" "}
                <Link href={routes.journey} className="font-semibold text-primary hover:underline">
                  Plan today&apos;s journey
                </Link>
              </p>
            ) : (
              <TrendChart
                kind="bar"
                title={`Activities completed each day over the last ${days.length} days`}
                xHeader="Date"
                points={days.map((d) => formatDateKey(d))}
                xLabels={days.map((d, i) =>
                  days.length <= 7
                    ? weekdayShort(d)
                    : (days.length - 1 - i) % labelEvery === 0
                      ? formatDateKey(d).replace(/^\w+ /, "")
                      : "",
                )}
                series={[
                  {
                    key: "completed",
                    label: "Activities",
                    color: "var(--primary)",
                    values: activity.perDay,
                    display: activity.perDay.map((n) => `${n} ${n === 1 ? "activity" : "activities"}`),
                  },
                ]}
                yMin={0}
                yMax={maxPerDay}
                yTicks={[0, Math.round(maxPerDay / 2), maxPerDay].map((v) => ({ value: v, label: String(v) }))}
              />
            )}
          </CardContent>
        </Card>
        <Card className="lg:col-span-2" aria-labelledby="reflections-title">
          <CardHeader>
            <CardTitle id="reflections-title">Reflections</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {reflections.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                As you check in, journal and complete activities, gentle reflections will appear here.
              </p>
            ) : (
              <ul className="space-y-2 text-sm">
                {reflections.map((r) => (
                  <li key={r} className="rounded-xl bg-surface-sage px-3 py-2">
                    {r}
                  </li>
                ))}
              </ul>
            )}
            {activity.categories.length > 0 ? (
              <div className="space-y-2">
                <p className="text-sm font-semibold">By type</p>
                <ul className="space-y-2">
                  {activity.categories.map(([cat, count]) => (
                    <li key={cat} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>{categoryLabel(cat)}</span>
                        <span className="font-semibold">{count}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-muted" aria-hidden="true">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${(count / activity.categories[0][1]) * 100}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <p className="text-xs text-muted-foreground">
              Based only on what you&apos;ve logged in myhealing. Not a clinical assessment.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
