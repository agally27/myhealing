"use client";

import { useActionState, useRef } from "react";
import { FormField } from "@/components/shared/form-field";
import { FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { scales } from "@/features/checkins/scales";
import { saveSleepAction } from "../actions";

const qualitySteps = scales.find((s) => s.key === "sleepQuality")!.steps;

export function SleepForm({ today, minDate }: { today: string; minDate: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action] = useActionState(
    async (prev: Awaited<ReturnType<typeof saveSleepAction>> | null, fd: FormData) => {
      const res = await saveSleepAction(prev, fd);
      if (res.ok) formRef.current?.reset();
      return res;
    },
    null,
  );
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  return (
    <form ref={formRef} action={action} className="space-y-5">
      <FormField
        label="Night ending on"
        name="sleepDate"
        type="date"
        defaultValue={today}
        max={today}
        min={minDate}
        required
        hint="The date you woke up. Logging the same night again updates it."
        errors={errors?.sleepDate}
      />
      <div className="grid grid-cols-2 gap-4">
        <FormField
          label="Went to bed"
          name="bedTime"
          type="time"
          defaultValue="23:00"
          required
          errors={errors?.bedTime}
        />
        <FormField
          label="Woke up"
          name="wakeTime"
          type="time"
          defaultValue="07:00"
          required
          errors={errors?.wakeTime}
        />
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">How did you sleep?</legend>
        <div className="flex flex-wrap gap-2">
          {qualitySteps.map((label, i) => (
            <label
              key={label}
              className="cursor-pointer rounded-full border border-border bg-card px-3.5 py-1.5 text-sm font-semibold transition-colors hover:border-primary/50 has-checked:border-primary has-checked:bg-accent has-checked:text-accent-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
            >
              <input type="radio" name="quality" value={i + 1} required className="sr-only" />
              {label}
            </label>
          ))}
        </div>
        {errors?.quality ? <p className="text-sm text-destructive">{errors.quality[0]}</p> : null}
      </fieldset>
      <div className="space-y-2">
        <Label htmlFor="sleep-notes">Notes (optional)</Label>
        <Textarea
          id="sleep-notes"
          name="notes"
          maxLength={500}
          rows={2}
          placeholder="Anything that affected your sleep?"
          className="rounded-xl bg-card"
        />
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Saving…">Log sleep</SubmitButton>
    </form>
  );
}
