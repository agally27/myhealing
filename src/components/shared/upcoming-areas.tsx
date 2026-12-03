import type { LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export type UpcomingArea = { title: string; description: string; icon: LucideIcon };

/**
 * Honest placeholder for sections that are planned but not yet built:
 * nothing here is clickable or pretends to work.
 */
export function UpcomingAreas({ areas, note }: { areas: readonly UpcomingArea[]; note: string }) {
  return (
    <section aria-label="Coming soon" className="space-y-4">
      <p className="text-sm text-muted-foreground">{note}</p>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {areas.map(({ title, description, icon: Icon }) => (
          <li key={title} className="flex gap-4 rounded-(--radius) border border-border bg-card/60 p-5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-sans text-base font-bold">{title}</h2>
                <Badge variant="secondary" className="rounded-full">
                  Coming soon
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">{description}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
