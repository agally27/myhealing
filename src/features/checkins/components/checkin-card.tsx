"use client";

import { Pencil } from "lucide-react";
import { useActionState, useState } from "react";
import { FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { SupportResources } from "@/components/shared/support-resources";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { saveCheckinAction } from "../actions";
import { scaleLabel, scales, suggestsSupport, type ScaleKey } from "../scales";

export type TodayCheckin = {
  mood: number;
  energy: number;
  stress: number;
  sleep_quality: number | null;
  note: string | null;
} | null;

const fieldFor: Record<ScaleKey, keyof NonNullable<TodayCheckin>> = {
  mood: "mood",
  energy: "energy",
  stress: "stress",
  sleepQuality: "sleep_quality",
};

export function CheckinCard({ today }: { today: TodayCheckin }) {
  const [editing, setEditing] = useState(!today);
  const [state, action] = useActionState(
    async (prev: Awaited<ReturnType<typeof saveCheckinAction>> | null, fd: FormData) => {
      const res = await saveCheckinAction(prev, fd);
      if (res.ok) setEditing(false);
      return res;
    },
    null,
  );

  return (
    <Card className="animate-rise-in" aria-labelledby="checkin-title">
      <CardHeader>
        <CardTitle id="checkin-title">Daily check-in</CardTitle>
        <CardDescription>
          {today && !editing ? "Here's how you said you were today." : "A moment to notice how you are, right now."}
        </CardDescription>
        {today && !editing ? (
          <CardAction>
            <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
              <Pencil /> Update
            </Button>
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-5">
        {today && !editing ? (
          <>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {scales.map((s) => {
                const label = scaleLabel(s.key, today[fieldFor[s.key]] as number | null);
                return (
                  <div key={s.key} className="rounded-2xl bg-surface-sage px-4 py-3">
                    <dt className="text-xs font-semibold text-muted-foreground">{s.label}</dt>
                    <dd className="font-heading text-lg">{label ?? "—"}</dd>
                  </div>
                );
              })}
            </dl>
            {today.note ? <p className="rounded-2xl bg-muted px-4 py-3 text-sm italic">“{today.note}”</p> : null}
            {suggestsSupport(today) ? <SupportResources /> : null}
            <FormMessage state={state} />
          </>
        ) : (
          <form action={action} className="space-y-5">
            {scales.map((scale) => (
              <ScalePicker
                key={scale.key}
                name={scale.key}
                question={scale.question}
                steps={scale.steps}
                optional={scale.key === "sleepQuality"}
                defaultValue={today ? (today[fieldFor[scale.key]] as number | null) : null}
                error={state && !state.ok ? state.fieldErrors?.[scale.key]?.[0] : undefined}
              />
            ))}
            <div className="space-y-2">
              <Label htmlFor="checkin-note">Anything on your mind? (optional)</Label>
              <Textarea
                id="checkin-note"
                name="note"
                maxLength={500}
                rows={2}
                defaultValue={today?.note ?? ""}
                className="rounded-xl bg-card"
              />
            </div>
            <FormMessage state={state} />
            <div className="flex justify-end gap-2">
              {today ? (
                <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
                  Cancel
                </Button>
              ) : null}
              <SubmitButton pendingLabel="Saving…">Save check-in</SubmitButton>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

function ScalePicker({
  name,
  question,
  steps,
  optional,
  defaultValue,
  error,
}: {
  name: string;
  question: string;
  steps: readonly string[];
  optional?: boolean;
  defaultValue: number | null;
  error?: string;
}) {
  return (
    <fieldset className="space-y-2" aria-invalid={Boolean(error) || undefined}>
      <legend className="text-sm font-semibold">
        {question} {optional ? <span className="font-normal text-muted-foreground">(optional)</span> : null}
      </legend>
      <div className="grid grid-cols-5 gap-1.5">
        {steps.map((label, i) => (
          <label
            key={label}
            className={cn(
              "flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-border bg-card px-1 py-2 text-center text-xs font-semibold transition-all select-none sm:text-sm",
              "hover:border-primary/50 has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground",
              "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
            )}
          >
            <input type="radio" name={name} value={i + 1} defaultChecked={defaultValue === i + 1} className="sr-only" />
            {label}
          </label>
        ))}
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </fieldset>
  );
}
