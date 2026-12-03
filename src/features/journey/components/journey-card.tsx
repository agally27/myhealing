import { CalendarCheck } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { routes } from "@/lib/routes";
import { JourneyPlan, PlanMyDayButton, type PlanItem } from "./journey-plan";

export function JourneyCard({ items, hasActivities }: { items: PlanItem[]; hasActivities: boolean }) {
  const done = items.filter((i) => i.status === "completed").length;
  return (
    <Card className="animate-rise-in" aria-labelledby="journey-card-title">
      <CardHeader>
        <CardTitle id="journey-card-title">Today&apos;s journey</CardTitle>
        <CardDescription>
          {items.length === 0 ? "A few small things to care for yourself today." : `${done} of ${items.length} done`}
        </CardDescription>
        <CardAction>
          <Link href={routes.journey} className="text-sm font-semibold text-primary hover:underline">
            Open
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent>
        {items.length > 0 ? (
          <JourneyPlan items={items} compact />
        ) : hasActivities ? (
          <EmptyState
            icon={CalendarCheck}
            title="No plan yet today"
            description="We'll suggest a few short activities that fit your day."
            action={<PlanMyDayButton />}
          />
        ) : (
          <EmptyState
            icon={CalendarCheck}
            title="Activities are on their way"
            description="Our activity library is being prepared."
          />
        )}
      </CardContent>
    </Card>
  );
}
