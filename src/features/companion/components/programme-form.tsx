"use client";

import { useActionState } from "react";
import { FormField } from "@/components/shared/form-field";
import { FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { createProgrammeAction } from "../programme-actions";
import { programmeDurations } from "../programmes";

export function ProgrammeForm() {
  const [state, action] = useActionState(createProgrammeAction, null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  return (
    <form action={action} className="space-y-4">
      <FormMessage state={state} />
      <FormField
        label="What would you like to focus on?"
        name="focus"
        placeholder="e.g. winding down better in the evenings"
        maxLength={200}
        required
        errors={errors?.focus}
        hint="Your companion will build a gentle plan from the myhealing activity library."
      />
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">How long?</legend>
        <div className="flex flex-wrap gap-2">
          {programmeDurations.map((days, i) => (
            <label
              key={days}
              className="flex cursor-pointer items-center gap-2 rounded-xl border border-border px-3 py-2 text-sm has-checked:border-primary has-checked:bg-accent"
            >
              <input
                type="radio"
                name="durationDays"
                value={days}
                defaultChecked={i === 0}
                className="accent-primary"
              />
              {days} days
            </label>
          ))}
        </div>
      </fieldset>
      <SubmitButton pendingLabel="Creating your programme…">Create programme</SubmitButton>
    </form>
  );
}
