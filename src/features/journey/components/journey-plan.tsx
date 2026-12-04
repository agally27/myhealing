"use client";

import {
  CalendarClock,
  Check,
  Clock,
  MessageCircleHeart,
  MoreHorizontal,
  SkipForward,
  Sparkles,
  Trash2,
  Undo2,
} from "lucide-react";
import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ActionResult } from "@/lib/action-result";
import { activityPath } from "@/lib/routes";
import { cn } from "@/lib/utils";
import {
  planMyDayAction,
  planWithCompanionAction,
  removeJourneyItemAction,
  rescheduleJourneyItemAction,
  setJourneyItemStatusAction,
} from "../actions";
import { categoryLabel } from "../catalogue";

export type PlanItem = {
  id: string;
  status: string;
  reason: string | null;
  rescheduled_from: string | null;
  activity: { slug: string; title: string; category: string; duration_minutes: number };
};

type Change = { id: string; status: string | null };

function toFormData(entries: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(entries)) fd.set(k, v);
  return fd;
}

function report(res: ActionResult) {
  if (!res.ok) toast.error(res.error);
  else if (res.message) toast.success(res.message);
}

export function JourneyPlan({ items, compact = false }: { items: PlanItem[]; compact?: boolean }) {
  const [optimistic, apply] = useOptimistic(items, (current, change: Change) =>
    change.status === null
      ? current.filter((i) => i.id !== change.id)
      : current.map((i) => (i.id === change.id ? { ...i, status: change.status! } : i)),
  );
  const [, startTransition] = useTransition();

  function setStatus(id: string, status: string) {
    startTransition(async () => {
      apply({ id, status });
      const res = await setJourneyItemStatusAction(toFormData({ itemId: id, status }));
      if (!res.ok) toast.error(res.error);
    });
  }
  function move(id: string, days: number) {
    startTransition(async () => {
      apply({ id, status: null });
      report(await rescheduleJourneyItemAction(toFormData({ itemId: id, days: String(days) })));
    });
  }
  function remove(id: string) {
    startTransition(async () => {
      apply({ id, status: null });
      report(await removeJourneyItemAction(toFormData({ itemId: id })));
    });
  }

  return (
    <ul className="space-y-2.5" aria-label="Today's activities">
      {optimistic.map((item) => {
        const done = item.status === "completed";
        const skipped = item.status === "skipped";
        return (
          <li
            key={item.id}
            className={cn(
              "flex items-start gap-3 rounded-2xl bg-muted/60 p-3 transition-opacity",
              skipped && "opacity-60",
            )}
          >
            <button
              type="button"
              onClick={() => setStatus(item.id, done ? "planned" : "completed")}
              aria-pressed={done}
              aria-label={done ? `Mark "${item.activity.title}" as not done` : `Mark "${item.activity.title}" as done`}
              className={cn(
                "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-primary/50 transition-colors",
                done && "border-primary bg-primary text-primary-foreground",
              )}
            >
              {done ? <Check className="size-4" strokeWidth={3} /> : null}
            </button>
            <div className="min-w-0 flex-1 space-y-1">
              <Link
                href={activityPath(item.activity.slug)}
                className={cn("font-semibold hover:underline", done && "text-muted-foreground line-through")}
              >
                {item.activity.title}
              </Link>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Clock className="size-3.5" aria-hidden="true" /> {item.activity.duration_minutes} min
                </span>
                <span>{categoryLabel(item.activity.category)}</span>
                {skipped ? <Badge variant="outline">Skipped</Badge> : null}
              </p>
              {!compact && item.reason ? <p className="text-sm text-muted-foreground">{item.reason}</p> : null}
            </div>
            {!compact ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon-sm" aria-label={`More options for "${item.activity.title}"`}>
                    <MoreHorizontal />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {skipped ? (
                    <DropdownMenuItem onSelect={() => setStatus(item.id, "planned")}>
                      <Undo2 /> Bring back
                    </DropdownMenuItem>
                  ) : !done ? (
                    <DropdownMenuItem onSelect={() => setStatus(item.id, "skipped")}>
                      <SkipForward /> Skip today
                    </DropdownMenuItem>
                  ) : null}
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel className="text-xs text-muted-foreground">Move to</DropdownMenuLabel>
                  <DropdownMenuItem onSelect={() => move(item.id, 1)}>
                    <CalendarClock /> Tomorrow
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => move(item.id, 2)}>
                    <CalendarClock /> The day after
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => move(item.id, 7)}>
                    <CalendarClock /> In a week
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onSelect={() => remove(item.id)}>
                    <Trash2 /> Remove from plan
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

export function PlanMyDayButton({
  label = "Plan my day",
  variant = "default",
  mode = "rules",
}: {
  label?: string;
  variant?: "default" | "secondary" | "outline";
  /** "companion" asks the AI companion to choose (falls back to the rule-based plan). */
  mode?: "rules" | "companion";
}) {
  const [pending, startTransition] = useTransition();
  const action = mode === "companion" ? planWithCompanionAction : planMyDayAction;
  return (
    <Button
      variant={variant}
      disabled={pending}
      aria-busy={pending || undefined}
      onClick={() => startTransition(async () => report(await action()))}
    >
      {mode === "companion" ? <MessageCircleHeart aria-hidden="true" /> : <Sparkles aria-hidden="true" />}
      {pending ? "Planning…" : label}
    </Button>
  );
}
