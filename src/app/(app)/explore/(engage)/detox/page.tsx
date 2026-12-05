import { PhoneOff } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DeleteLogButton } from "@/features/engagement/components/delete-log-button";
import { DetoxForm } from "@/features/engagement/components/log-forms";
import { detoxFelt, detoxKinds, formatMinutes, labelOf, weeklyMinutes } from "@/features/engagement/options";
import { listDetox } from "@/features/engagement/server/service";
import { addDays, formatDateKey, localDateKey } from "@/lib/dates";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Digital detox" };

const ideas = [
  "Keep your phone out of the bedroom and use an ordinary alarm clock.",
  "Turn off all but the most important notifications for a day.",
  "Choose one meal a day with no screens at the table.",
  "Leave your phone at home for a short walk.",
  "Move social apps off your home screen for a week and notice what changes.",
];

export default function DetoxPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Digital detox"
        description="Time away from your phone and screens, on your terms. This is about noticing how you feel with a bit more space, not giving technology up."
      />
      <Suspense fallback={<PageSkeleton />}>
        <Detox />
      </Suspense>
    </div>
  );
}

async function Detox() {
  const { user, profile } = await requireMember();
  const today = localDateKey(new Date(), profile.timezone);
  const entries = await listDetox(await createSupabaseServerClient(), user.id, addDays(today, -29));
  const week = weeklyMinutes(entries, today);

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <div className="space-y-5 lg:col-span-2">
        <Card aria-labelledby="detox-ideas-title">
          <CardHeader>
            <CardTitle id="detox-ideas-title">Ideas to try</CardTitle>
            <CardDescription>
              Screen-free this week: <span data-testid="detox-week">{formatMinutes(week)}</span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1.5 pl-5 text-sm">
              {ideas.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <Card aria-labelledby="log-detox-title">
          <CardHeader>
            <CardTitle id="log-detox-title">Log screen-free time</CardTitle>
            <CardDescription>Only you can see this. It counts towards your progress as relaxation.</CardDescription>
          </CardHeader>
          <CardContent>
            <DetoxForm today={today} minDate={addDays(today, -30)} />
          </CardContent>
        </Card>
      </div>
      <section aria-labelledby="detox-recent" className="space-y-3 lg:col-span-3">
        <h2 id="detox-recent" className="font-heading text-xl">
          Last 30 days
        </h2>
        {entries.length === 0 ? (
          <EmptyState
            icon={PhoneOff}
            title="Nothing logged yet"
            description="Try an hour without your phone this evening, then note how it went."
          />
        ) : (
          <ul className="space-y-3">
            {entries.map((e) => {
              const label = `${formatMinutes(e.minutes)} ${labelOf(detoxKinds, e.kind).toLowerCase()} on ${formatDateKey(e.occurred_on)}`;
              return (
                <li key={e.id} className="flex gap-3 rounded-(--radius) border border-border bg-card p-4">
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="font-semibold">
                      {formatMinutes(e.minutes)} · {labelOf(detoxKinds, e.kind)}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {formatDateKey(e.occurred_on)}
                      {e.felt ? ` · ${labelOf(detoxFelt, e.felt).toLowerCase()}` : ""}
                    </p>
                    {e.intention ? <p className="text-sm">Instead: {e.intention}</p> : null}
                    {e.reflection ? <p className="text-sm italic">“{e.reflection}”</p> : null}
                  </div>
                  <DeleteLogButton id={e.id} kind="detox" label={label} />
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
