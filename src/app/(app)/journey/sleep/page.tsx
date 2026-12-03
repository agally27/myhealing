import { Moon } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { TrendChart } from "@/components/charts/trend-chart";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { scaleLabel } from "@/features/checkins/scales";
import { SleepForm } from "@/features/sleep/components/sleep-form";
import { SleepHistory } from "@/features/sleep/components/sleep-history";
import { listSleepSince } from "@/features/sleep/server/service";
import { formatDuration, summariseSleep } from "@/features/sleep/summary";
import { addDays, formatDateKey, lastNDays, localDateKey, weekdayShort } from "@/lib/dates";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Sleep" };

export default function SleepPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Sleep" description="A simple sleep journal. Notice your patterns without judging them." />
      <Suspense fallback={<PageSkeleton />}>
        <Sleep />
      </Suspense>
    </div>
  );
}

async function Sleep() {
  const { user, profile } = await requireMember();
  const today = localDateKey(new Date(), profile.timezone);
  const supabase = await createSupabaseServerClient();
  const rows = await listSleepSince(supabase, user.id, addDays(today, -60));
  const days = lastNDays(today, 14);
  const recent = rows.filter((r) => r.sleep_date >= days[0]);
  const summary = summariseSleep(recent);
  const byDate = new Map(rows.map((r) => [r.sleep_date, r]));

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <Card className="lg:col-span-2" aria-labelledby="log-sleep-title">
        <CardHeader>
          <CardTitle id="log-sleep-title">Log a night</CardTitle>
          <CardDescription>Roughly is fine. This is for you.</CardDescription>
        </CardHeader>
        <CardContent>
          <SleepForm today={today} minDate={addDays(today, -60)} />
        </CardContent>
      </Card>
      <div className="space-y-5 lg:col-span-3">
        <Card aria-labelledby="sleep-trend-title">
          <CardHeader>
            <CardTitle id="sleep-trend-title">Last 14 nights</CardTitle>
            <CardDescription>
              {summary.nights === 0
                ? "Your nights will appear here once you log them."
                : `${summary.nights} ${summary.nights === 1 ? "night" : "nights"} logged · average ${formatDuration(summary.averageMinutes)}${summary.averageBedtime ? ` · usual bedtime around ${summary.averageBedtime}` : ""}`}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {summary.nights === 0 ? (
              <EmptyState icon={Moon} title="No nights logged yet" description="Log last night to get started." />
            ) : (
              <TrendChart
                kind="bar"
                title="Hours slept over the last 14 nights"
                xHeader="Night ending"
                points={days.map((d) => formatDateKey(d))}
                xLabels={days.map((d, i) => (i % 2 === 1 || d === today ? weekdayShort(d) : ""))}
                series={[
                  {
                    key: "hours",
                    label: "Sleep",
                    color: "var(--primary)",
                    values: days.map((d) => {
                      const m = byDate.get(d)?.duration_minutes;
                      return m == null ? null : Math.min(m / 60, 12);
                    }),
                    display: days.map((d) => {
                      const r = byDate.get(d);
                      return r
                        ? `${formatDuration(r.duration_minutes)}, ${scaleLabel("sleepQuality", r.quality)}`
                        : null;
                    }),
                  },
                ]}
                yMin={0}
                yMax={12}
                yTicks={[0, 4, 8, 12].map((h) => ({ value: h, label: `${h}h` }))}
              />
            )}
            {summary.observations.length > 0 ? (
              <ul className="space-y-2 rounded-2xl bg-surface-sage p-4 text-sm">
                {summary.observations.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
            ) : null}
            <p className="text-xs text-muted-foreground">
              These reflections come from what you&apos;ve logged and aren&apos;t a medical assessment. If poor sleep is
              affecting your daily life, consider speaking to your GP.
            </p>
          </CardContent>
        </Card>
        {rows.length > 0 ? (
          <Card aria-labelledby="sleep-history-title">
            <CardHeader>
              <CardTitle id="sleep-history-title">Recent nights</CardTitle>
            </CardHeader>
            <CardContent>
              <SleepHistory rows={rows.slice(0, 14)} />
            </CardContent>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
