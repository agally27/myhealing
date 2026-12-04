import { CalendarCheck, Leaf } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { HydrationCard } from "@/features/hydration/components/hydration-card";
import { getGlasses } from "@/features/hydration/server/service";
import { JourneyPlan, PlanMyDayButton } from "@/features/journey/components/journey-plan";
import { toPlanItems } from "@/features/journey/plan-items";
import { listJourneyItems, listPublishedActivities } from "@/features/journey/server/service";
import { formatLongDate, localDateKey } from "@/lib/dates";
import { routes } from "@/lib/routes";
import { aiStatus } from "@/server/ai/provider";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Today's journey" };

export default function JourneyTodayPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <JourneyToday />
    </Suspense>
  );
}

async function JourneyToday() {
  const { user, profile } = await requireMember();
  const now = new Date();
  const today = localDateKey(now, profile.timezone);
  const supabase = await createSupabaseServerClient();
  const [items, glasses, catalogue] = await Promise.all([
    listJourneyItems(supabase, user.id, today),
    getGlasses(supabase, user.id, today),
    listPublishedActivities(supabase),
  ]);
  const companion = aiStatus().available;
  const done = items.filter((i) => i.status === "completed");
  const minutes = done.reduce((sum, i) => sum + i.activity!.duration_minutes, 0);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={formatLongDate(now, profile.timezone)}
        title="Today's journey"
        description="A small, gentle plan shaped by your goals, your check-in and the time you have."
        actions={
          items.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              <PlanMyDayButton label="Suggest more" variant="outline" />
              {companion ? <PlanMyDayButton label="Ask your companion" variant="outline" mode="companion" /> : null}
            </div>
          ) : null
        }
      />
      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3" aria-labelledby="plan-title">
          <CardHeader>
            <CardTitle id="plan-title">Your plan</CardTitle>
            <CardDescription>
              {items.length === 0
                ? "Nothing planned yet."
                : `${done.length} of ${items.length} done${minutes ? ` · ${minutes} minutes of care` : ""}`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {items.length > 0 ? (
              <JourneyPlan items={toPlanItems(items)} />
            ) : catalogue.length === 0 ? (
              <EmptyState
                icon={Leaf}
                title="Activities are on their way"
                description="Our team is preparing the activity library. Your plan will appear here once it's ready."
              />
            ) : (
              <EmptyState
                icon={CalendarCheck}
                title="Ready when you are"
                description="We'll suggest a few short activities. A check-in first helps us match your energy today."
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    <PlanMyDayButton />
                    {companion ? (
                      <PlanMyDayButton label="Plan with your companion" variant="outline" mode="companion" />
                    ) : null}
                  </div>
                }
              />
            )}
            {catalogue.length > 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">
                Want something specific?{" "}
                <Link href={routes.activities} className="font-semibold text-primary hover:underline">
                  Browse all activities
                </Link>
              </p>
            ) : null}
          </CardContent>
        </Card>
        <div className="lg:col-span-2">
          <HydrationCard glasses={glasses} />
        </div>
      </div>
    </div>
  );
}
