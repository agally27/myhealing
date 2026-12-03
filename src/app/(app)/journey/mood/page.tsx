import { HeartPulse } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { TrendChart } from "@/components/charts/trend-chart";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { SupportResources } from "@/components/shared/support-resources";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { scaleLabel, scales } from "@/features/checkins/scales";
import { listCheckinNotesSince, listCheckinsSince } from "@/features/checkins/server/service";
import { RangeTabs } from "@/features/progress/components/range-tabs";
import { RANGES, averageLabel, parseRange, summariseCheckins } from "@/features/progress/summaries";
import { formatDateKey, lastNDays, localDateKey, weekdayShort } from "@/lib/dates";
import { routes } from "@/lib/routes";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Mood history" };

const allowed = ["week", "month", "quarter"] as const;
const seriesDef = [
  { key: "mood", label: "Mood", color: "var(--chart-1)" },
  { key: "energy", label: "Energy", color: "var(--chart-2)" },
  { key: "stress", label: "Stress", color: "var(--chart-3)" },
] as const;

export default function MoodPage({ searchParams }: PageProps<"/journey/mood">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Mood searchParams={searchParams} />
    </Suspense>
  );
}

async function Mood({ searchParams }: Pick<PageProps<"/journey/mood">, "searchParams">) {
  const range = parseRange((await searchParams).range, [...allowed]);
  const { user, profile } = await requireMember();
  const today = localDateKey(new Date(), profile.timezone);
  const days = lastNDays(today, RANGES[range]);
  const supabase = await createSupabaseServerClient();
  const rows = await listCheckinsSince(supabase, user.id, days[0]);
  const byDate = new Map(rows.map((r) => [r.checkin_date, r]));
  const summary = summariseCheckins(rows, days.length);
  const labelEvery = days.length <= 7 ? 1 : days.length <= 30 ? 5 : 15;
  const moodSteps = scales.find((s) => s.key === "mood")!.steps;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mood history"
        description="Look back gently at how you've been feeling. Every day counts, including the hard ones."
        actions={<RangeTabs base={routes.mood} current={range} ranges={[...allowed]} />}
      />
      {summary.logged === 0 ? (
        <EmptyState
          icon={HeartPulse}
          title="No check-ins in this period"
          description="Your daily check-ins on Home will build up your mood history."
          action={
            <Button asChild>
              <Link href={routes.home}>Check in now</Link>
            </Button>
          }
        />
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Days checked in", value: `${summary.logged} of ${days.length}` },
              { label: "Typical mood", value: averageLabel("mood", summary.avgMood) },
              { label: "Typical energy", value: averageLabel("energy", summary.avgEnergy) },
              { label: "Typical stress", value: averageLabel("stress", summary.avgStress) },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl bg-card p-4 shadow-soft">
                <dt className="text-xs font-semibold text-muted-foreground">{s.label}</dt>
                <dd className="mt-1 font-heading text-xl">{s.value}</dd>
              </div>
            ))}
          </dl>
          <Card aria-labelledby="mood-trend-title">
            <CardHeader>
              <CardTitle id="mood-trend-title">How you&apos;ve been</CardTitle>
              <CardDescription>Self-reported on a five-point scale. Gaps are days without a check-in.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <TrendChart
                kind="line"
                title={`Mood, energy and stress over the last ${days.length} days`}
                xHeader="Date"
                points={days.map((d) => formatDateKey(d))}
                xLabels={days.map((d, i) =>
                  days.length <= 7
                    ? weekdayShort(d)
                    : (days.length - 1 - i) % labelEvery === 0
                      ? formatDateKey(d).replace(/^\w+ /, "")
                      : "",
                )}
                series={seriesDef.map((s) => ({
                  ...s,
                  values: days.map((d) => byDate.get(d)?.[s.key] ?? null),
                  display: days.map((d) => scaleLabel(s.key, byDate.get(d)?.[s.key])),
                }))}
                yMin={1}
                yMax={5}
                yTicks={[1, 3, 5].map((v) => ({ value: v, label: moodSteps[v - 1] }))}
              />
              <ul className="space-y-1.5 rounded-2xl bg-surface-sage p-4 text-sm">
                {summary.observations.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
              <p className="text-xs text-muted-foreground">
                These are your own reflections, not clinical measurements.
              </p>
            </CardContent>
          </Card>
          {summary.avgMood !== null && summary.avgMood < 2 ? (
            <SupportResources intro="It looks like things have felt low for a while. You don't have to go through it alone." />
          ) : null}
          <Card aria-labelledby="notes-title">
            <CardHeader>
              <CardTitle id="notes-title">Your check-in notes</CardTitle>
            </CardHeader>
            <CardContent>
              <CheckinNotes userId={user.id} from={days[0]} />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

async function CheckinNotes({ userId, from }: { userId: string; from: string }) {
  const supabase = await createSupabaseServerClient();
  const notes = await listCheckinNotesSince(supabase, userId, from);
  if (notes.length === 0) return <p className="text-sm text-muted-foreground">No notes in this period.</p>;
  return (
    <ul className="divide-y divide-border">
      {notes.map((n) => (
        <li key={n.checkin_date} className="py-3">
          <p className="text-xs font-semibold text-muted-foreground">
            {formatDateKey(n.checkin_date)} · {scaleLabel("mood", n.mood)}
          </p>
          <p className="mt-1 text-sm">{n.note}</p>
        </li>
      ))}
    </ul>
  );
}
