import { Target } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AddGoalForm, GoalList } from "@/features/goals/components/goal-list";
import { listGoals } from "@/features/goals/server/service";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Goals" };

export default function GoalsPage() {
  return (
    <div className="space-y-8">
      <PageHeader title="Your goals" description="Hold them lightly. Achieve, archive or let go whenever you like." />
      <Suspense fallback={<PageSkeleton />}>
        <Goals />
      </Suspense>
    </div>
  );
}

async function Goals() {
  const { user } = await requireMember();
  const goals = await listGoals(await createSupabaseServerClient(), user.id, ["active", "completed", "archived"]);
  const groups = [
    { title: "Active", items: goals.filter((g) => g.status === "active") },
    { title: "Achieved", items: goals.filter((g) => g.status === "completed") },
    { title: "Archived", items: goals.filter((g) => g.status === "archived") },
  ];
  return (
    <div className="space-y-5">
      <Card>
        <CardContent>
          <AddGoalForm />
        </CardContent>
      </Card>
      {goals.length === 0 ? (
        <EmptyState icon={Target} title="No goals yet" description="Add one above whenever you're ready." />
      ) : null}
      {groups
        .filter((g) => g.items.length > 0)
        .map((group) => (
          <Card key={group.title}>
            <CardHeader>
              <CardTitle>{group.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <GoalList goals={group.items} manage />
            </CardContent>
          </Card>
        ))}
    </div>
  );
}
