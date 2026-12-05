import { Trees } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { DeleteLogButton } from "@/features/engagement/components/delete-log-button";
import { NatureForm } from "@/features/engagement/components/log-forms";
import {
  formatMinutes,
  labelOf,
  NATURE_EVIDENCE,
  NATURE_WEEKLY_MINUTES,
  natureActivities,
  natureFeelings,
  natureSettings,
  weeklyMinutes,
} from "@/features/engagement/options";
import { listNature } from "@/features/engagement/server/service";
import { addDays, formatDateKey, localDateKey } from "@/lib/dates";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Time in nature" };

export default function NaturePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Time in nature"
        description="Parks, gardens, woods, water, even a tree-lined street: time in green and blue spaces can help you feel better. Log it here and it counts towards your progress."
      />
      <Suspense fallback={<PageSkeleton />}>
        <Nature />
      </Suspense>
    </div>
  );
}

async function Nature() {
  const { user, profile } = await requireMember();
  const today = localDateKey(new Date(), profile.timezone);
  const entries = await listNature(await createSupabaseServerClient(), user.id, addDays(today, -29));
  const week = weeklyMinutes(entries, today);
  const pct = Math.min(100, Math.round((week / NATURE_WEEKLY_MINUTES) * 100));

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <div className="space-y-5 lg:col-span-2">
        <Card aria-labelledby="nature-week-title">
          <CardHeader>
            <CardTitle id="nature-week-title">Your last 7 days</CardTitle>
            <CardDescription>
              People who spend about two hours a week in nature, in one go or spread out, are more likely to report good
              health and wellbeing.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-2xl font-semibold" data-testid="nature-week">
              {formatMinutes(week)} <span className="text-base font-normal text-muted-foreground">of 2 hours</span>
            </p>
            <Progress value={pct} aria-label="Time in nature this week, towards two hours" />
            <p className="text-xs text-muted-foreground">
              Source:{" "}
              <a href={NATURE_EVIDENCE.url} className="underline" target="_blank" rel="noopener noreferrer">
                {NATURE_EVIDENCE.citation}
              </a>{" "}
              This is an association from a large survey, not a target you have to hit.
            </p>
          </CardContent>
        </Card>
        <Card aria-labelledby="log-nature-title">
          <CardHeader>
            <CardTitle id="log-nature-title">Log time outside</CardTitle>
            <CardDescription>Only you can see this.</CardDescription>
          </CardHeader>
          <CardContent>
            <NatureForm today={today} minDate={addDays(today, -30)} />
          </CardContent>
        </Card>
      </div>
      <section aria-labelledby="nature-recent" className="space-y-3 lg:col-span-3">
        <h2 id="nature-recent" className="font-heading text-xl">
          Last 30 days
        </h2>
        {entries.length === 0 ? (
          <EmptyState
            icon={Trees}
            title="Nothing logged yet"
            description="Even ten minutes in a park or by a window with a view of trees is worth noting."
          />
        ) : (
          <ul className="space-y-3">
            {entries.map((e) => {
              const label = `${formatMinutes(e.minutes)} in ${labelOf(natureSettings, e.setting).toLowerCase()} on ${formatDateKey(e.occurred_on)}`;
              return (
                <li key={e.id} className="flex gap-3 rounded-(--radius) border border-border bg-card p-4">
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="font-semibold">
                      {formatMinutes(e.minutes)} · {labelOf(natureSettings, e.setting)}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {formatDateKey(e.occurred_on)} · {labelOf(natureActivities, e.activity)}
                      {e.feeling ? ` · felt ${labelOf(natureFeelings, e.feeling).toLowerCase()}` : ""}
                    </p>
                    {e.noticed ? <p className="text-sm italic">“{e.noticed}”</p> : null}
                  </div>
                  <DeleteLogButton id={e.id} kind="nature" label={label} />
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
