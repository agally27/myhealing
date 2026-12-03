import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { AffirmationCard } from "@/features/affirmations/components/affirmation-card";
import { getDailyAffirmation } from "@/features/affirmations/server/service";
import { CheckinCard } from "@/features/checkins/components/checkin-card";
import { WeeklySnapshot } from "@/features/checkins/components/weekly-snapshot";
import { getCheckinForDate, listCheckinsSince } from "@/features/checkins/server/service";
import { CustomiseDashboard } from "@/features/dashboard/components/customise-dashboard";
import { visibleSections } from "@/features/dashboard/sections";
import { GoalsCard } from "@/features/goals/components/goals-card";
import { HydrationCard } from "@/features/hydration/components/hydration-card";
import { getGlasses } from "@/features/hydration/server/service";
import { JourneyCard } from "@/features/journey/components/journey-card";
import { toPlanItems } from "@/features/journey/plan-items";
import { listJourneyItems, listPublishedActivities } from "@/features/journey/server/service";
import { listGoals } from "@/features/goals/server/service";
import { getPreferences } from "@/features/preferences/server/service";
import { dayPartForHour, formatLongDate, greeting, lastNDays, localDateKey, localHour } from "@/lib/dates";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Home" };

export default function HomePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <HomeDashboard />
    </Suspense>
  );
}

async function HomeDashboard() {
  const { user, profile } = await requireMember();
  const now = new Date();
  const tz = profile.timezone;
  const today = localDateKey(now, tz);
  const week = lastNDays(today, 7);

  const supabase = await createSupabaseServerClient();
  const [prefs, todayCheckin, recent, affirmation, goals, journey, catalogue, glasses] = await Promise.all([
    getPreferences(supabase, user.id),
    getCheckinForDate(supabase, user.id, today),
    listCheckinsSince(supabase, user.id, week[0]),
    getDailyAffirmation(supabase, today),
    listGoals(supabase, user.id, ["active", "completed"]),
    listJourneyItems(supabase, user.id, today),
    listPublishedActivities(supabase),
    getGlasses(supabase, user.id, today),
  ]);

  const visible = visibleSections(prefs.dashboard_hidden_sections);
  const byDate = new Map(recent.map((c) => [c.checkin_date, c]));
  const days = week.map((date) => {
    const c = byDate.get(date);
    return { date, mood: c?.mood ?? null, energy: c?.energy ?? null, stress: c?.stress ?? null };
  });
  // Show recently achieved goals alongside active ones for a sense of progress.
  const goalItems = goals.filter(
    (g) => g.status === "active" || (g.completed_at && g.completed_at.slice(0, 10) >= week[0]),
  );

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={formatLongDate(now, tz)}
        title={greeting(dayPartForHour(localHour(now, tz)), profile.display_name)}
        description="Take a breath. Here's your space for today."
        actions={<CustomiseDashboard visible={visible} />}
      />

      {visible.length === 0 ? (
        <p className="text-muted-foreground">Your home is clear. Use “Customise” to bring sections back.</p>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-5">
        {visible.includes("checkin") ? (
          <div className="lg:col-span-3">
            <CheckinCard today={todayCheckin} />
          </div>
        ) : null}
        {visible.includes("affirmation") ? (
          <div className="lg:col-span-2">
            <AffirmationCard affirmation={affirmation} />
          </div>
        ) : null}
        {visible.includes("journey") ? (
          <div className="lg:col-span-3">
            <JourneyCard items={toPlanItems(journey)} hasActivities={catalogue.length > 0} />
          </div>
        ) : null}
        {visible.includes("goals") ? (
          <div className="lg:col-span-2">
            <GoalsCard goals={goalItems} />
          </div>
        ) : null}
        {visible.includes("snapshot") ? (
          <div className="lg:col-span-3">
            <WeeklySnapshot days={days} today={today} />
          </div>
        ) : null}
        {visible.includes("hydration") ? (
          <div className="lg:col-span-2">
            <HydrationCard glasses={glasses} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
