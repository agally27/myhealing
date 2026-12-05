import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { BreathingStudio } from "@/features/studios/components/breathing-studio";
import { WeekSummary } from "@/features/studios/components/week-summary";

export const metadata: Metadata = { title: "Breathe" };

export default function BreathePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Studio"
        title="Breathe"
        description="Follow the circle: it grows as you breathe in and softens as you breathe out. Breathe gently, never forcefully."
      />
      <Suspense fallback={<p className="h-5" />}>
        <WeekSummary studio="breathing" />
      </Suspense>
      <Card>
        <CardContent className="pt-6">
          <BreathingStudio />
        </CardContent>
      </Card>
      <p className="text-xs text-muted-foreground">
        If you have a heart or lung condition, or you’re pregnant, check with your GP before trying breath holds. Stop
        if you feel unwell.
      </p>
    </div>
  );
}
