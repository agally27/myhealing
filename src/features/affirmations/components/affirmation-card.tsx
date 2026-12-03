import { Feather } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function AffirmationCard({ affirmation }: { affirmation: { body: string } | null }) {
  return (
    <Card className="relative animate-rise-in bg-surface-sand" aria-labelledby="affirmation-title">
      <CardHeader>
        <CardTitle
          id="affirmation-title"
          className="font-sans text-sm font-semibold tracking-wide text-warm-foreground uppercase"
        >
          Today&apos;s affirmation
        </CardTitle>
      </CardHeader>
      <CardContent>
        {affirmation ? (
          <blockquote className="font-heading text-2xl leading-snug text-balance sm:text-[1.7rem]">
            {affirmation.body}
          </blockquote>
        ) : (
          <EmptyState
            icon={Feather}
            title="Affirmations are on their way"
            description="Our editors are preparing a collection. You'll find a new one here each day."
            className="border-foreground/15"
          />
        )}
      </CardContent>
    </Card>
  );
}
