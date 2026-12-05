"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { ActionButton } from "@/components/shared/action-button";
import { FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { activityPath } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { checkInAction, undoCheckInAction } from "../actions";

type Props = {
  day: { day_number: number; title: string; prompt: string; activity: { slug: string; title: string } | null };
  enrolmentId: string | null;
  done: { done_on: string; note: string | null } | null;
  isNext: boolean;
  canCheckIn: boolean;
};

export function ChallengeDayCard({ day, enrolmentId, done, isNext, canCheckIn }: Props) {
  const [state, action] = useActionState(checkInAction, null);
  const n = day.day_number;
  return (
    <li
      className={cn(
        "space-y-3 rounded-(--radius) border bg-card p-4",
        isNext ? "border-primary" : "border-border",
        done && "bg-muted/50",
      )}
      aria-label={`Day ${n}: ${day.title}${done ? ", done" : ""}`}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
            done ? "bg-primary text-primary-foreground" : "bg-accent text-accent-foreground",
          )}
          aria-hidden="true"
        >
          {done ? <Check className="size-4" /> : n}
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Day {n}
            {isNext ? " · next up" : ""}
          </p>
          <h3 className="font-semibold">{day.title}</h3>
          <p className="text-sm whitespace-pre-line">{day.prompt}</p>
          {day.activity ? (
            <p className="text-sm">
              Try:{" "}
              <Link href={activityPath(day.activity.slug)} className="font-semibold text-primary hover:underline">
                {day.activity.title}
              </Link>
            </p>
          ) : null}
        </div>
      </div>
      {done ? (
        <div className="flex flex-wrap items-center gap-3 pl-11 text-sm text-muted-foreground">
          <span>Done</span>
          {done.note ? <span className="italic">“{done.note}”</span> : null}
          {enrolmentId && canCheckIn ? (
            <ActionButton
              variant="ghost"
              size="sm"
              action={undoCheckInAction}
              fields={{ enrolmentId, day: String(n) }}
              aria-label={`Mark day ${n} as not done`}
            >
              Undo
            </ActionButton>
          ) : null}
        </div>
      ) : enrolmentId && canCheckIn ? (
        <form action={action} className="space-y-3 pl-11">
          <input type="hidden" name="enrolmentId" value={enrolmentId} />
          <input type="hidden" name="day" value={n} />
          <details className="text-sm">
            <summary className="cursor-pointer font-semibold text-primary">Add a note (optional)</summary>
            <div className="mt-2 space-y-2">
              <Label htmlFor={`note-${n}`} className="sr-only">
                Note for day {n}
              </Label>
              <Textarea id={`note-${n}`} name="note" maxLength={500} rows={2} className="rounded-xl bg-card" />
            </div>
          </details>
          <FormMessage state={state && !state.ok ? state : null} />
          <SubmitButton size="sm" variant={isNext ? "default" : "outline"} pendingLabel="Saving…">
            Mark day {n} done
          </SubmitButton>
        </form>
      ) : null}
    </li>
  );
}
