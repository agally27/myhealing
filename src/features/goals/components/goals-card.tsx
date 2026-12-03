import { Target } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { routes } from "@/lib/routes";
import { AddGoalForm, GoalList, type GoalItem } from "./goal-list";

export function GoalsCard({ goals }: { goals: GoalItem[] }) {
  return (
    <Card className="animate-rise-in" aria-labelledby="goals-title">
      <CardHeader>
        <CardTitle id="goals-title">Your intentions</CardTitle>
        <CardDescription>Gentle goals you&apos;re nurturing. No pressure, no streaks.</CardDescription>
        <CardAction>
          <Link href={routes.profileGoals} className="text-sm font-semibold text-primary hover:underline">
            Manage
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-4">
        {goals.length === 0 ? (
          <EmptyState icon={Target} title="No goals yet" description="Add something small you'd like to care for." />
        ) : (
          <GoalList goals={goals} />
        )}
        <AddGoalForm />
      </CardContent>
    </Card>
  );
}
