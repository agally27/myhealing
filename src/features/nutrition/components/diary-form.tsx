"use client";

import { useActionState, useRef } from "react";
import { FormField } from "@/components/shared/form-field";
import { FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Option } from "@/features/preferences/options";
import { saveDiaryEntryAction } from "../actions";
import { comfortScale, diaryMeals, energyScale, hungerScale, mealLabels } from "../options";

const chip =
  "cursor-pointer rounded-full border border-border bg-card px-3 py-1.5 text-sm font-semibold transition-colors hover:border-primary/50 has-checked:border-primary has-checked:bg-accent has-checked:text-accent-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50";

function Scale({ name, legend, options }: { name: string; legend: string; options: Option[] }) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o.value} className={chip}>
            <input type="radio" name={name} value={o.value} className="sr-only" />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function DiaryForm({
  today,
  minDate,
  recipe,
}: {
  today: string;
  minDate: string;
  recipe?: { id: string; title: string; meal: string } | null;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action] = useActionState(
    async (prev: Awaited<ReturnType<typeof saveDiaryEntryAction>> | null, fd: FormData) => {
      const res = await saveDiaryEntryAction(prev, fd);
      if (res.ok) formRef.current?.reset();
      return res;
    },
    null,
  );
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  return (
    <form ref={formRef} action={action} className="space-y-5">
      {recipe ? <input type="hidden" name="recipeId" value={recipe.id} /> : null}
      <FormField
        label="Day"
        name="entryDate"
        type="date"
        defaultValue={today}
        max={today}
        min={minDate}
        required
        errors={errors?.entryDate}
      />
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">Meal</legend>
        <div className="flex flex-wrap gap-2">
          {diaryMeals.map((m) => (
            <label key={m} className={chip}>
              <input
                type="radio"
                name="meal"
                value={m}
                required
                defaultChecked={recipe?.meal === m}
                className="sr-only"
              />
              {mealLabels[m]}
            </label>
          ))}
        </div>
        {errors?.meal ? <p className="text-sm text-destructive">{errors.meal[0]}</p> : null}
      </fieldset>
      <div className="space-y-2">
        <Label htmlFor="diary-description">What did you have?</Label>
        <Textarea
          id="diary-description"
          name="description"
          maxLength={500}
          rows={2}
          required
          defaultValue={recipe?.title ?? ""}
          placeholder="For example: porridge with banana, cup of tea"
          className="rounded-xl bg-card"
          aria-invalid={errors?.description ? true : undefined}
        />
        {errors?.description ? <p className="text-sm text-destructive">{errors.description[0]}</p> : null}
      </div>
      <Scale name="hungerBefore" legend="How hungry were you before? (optional)" options={hungerScale} />
      <Scale name="energyAfter" legend="Energy afterwards (optional)" options={energyScale} />
      <Scale name="comfortAfter" legend="How did your body feel afterwards? (optional)" options={comfortScale} />
      <div className="space-y-2">
        <Label htmlFor="diary-notes">Notes (optional)</Label>
        <Textarea
          id="diary-notes"
          name="notes"
          maxLength={1000}
          rows={2}
          placeholder="Where you were, who with, how you felt…"
          className="rounded-xl bg-card"
        />
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Saving…">Add to diary</SubmitButton>
    </form>
  );
}
