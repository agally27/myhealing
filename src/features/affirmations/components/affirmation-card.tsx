import { ArrowRight, Feather } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { routes } from "@/lib/routes";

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
          <div className="space-y-4">
            <blockquote className="font-heading text-2xl leading-snug text-balance sm:text-[1.7rem]">
              {affirmation.body}
            </blockquote>
            <Link
              href={routes.affirmations}
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
            >
              Keep it or make a card <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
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
