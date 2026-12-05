"use client";

import { useActionState, useRef } from "react";
import { FormField } from "@/components/shared/form-field";
import { FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ActionResult } from "@/lib/action-result";
import { logDetoxAction, logNatureAction } from "../actions";
import { detoxFelt, detoxKinds, natureActivities, natureFeelings, natureSettings } from "../options";

const chip =
  "cursor-pointer rounded-full border border-border bg-card px-3 py-1.5 text-sm font-semibold transition-colors hover:border-primary/50 has-checked:border-primary has-checked:bg-accent has-checked:text-accent-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50";

function Chips({
  name,
  legend,
  options,
  required,
  defaultValue,
  errors,
}: {
  name: string;
  legend: string;
  options: readonly { value: string; label: string }[];
  required?: boolean;
  defaultValue?: string;
  errors?: string[];
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o.value} className={chip}>
            <input
              type="radio"
              name={name}
              value={o.value}
              required={required}
              defaultChecked={o.value === defaultValue}
              className="sr-only"
            />
            {o.label}
          </label>
        ))}
      </div>
      {errors?.length ? <p className="text-sm text-destructive">{errors[0]}</p> : null}
    </fieldset>
  );
}

function useResettingAction(
  fn: (prev: ActionResult | null, fd: FormData) => Promise<ActionResult>,
  form: React.RefObject<HTMLFormElement | null>,
) {
  return useActionState(async (prev: ActionResult | null, fd: FormData) => {
    const res = await fn(prev, fd);
    if (res.ok) form.current?.reset();
    return res;
  }, null);
}

function TextArea({
  id,
  name,
  label,
  max,
  placeholder,
}: {
  id: string;
  name: string;
  label: string;
  max: number;
  placeholder?: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Textarea id={id} name={name} maxLength={max} rows={2} placeholder={placeholder} className="rounded-xl bg-card" />
    </div>
  );
}

export function NatureForm({ today, minDate }: { today: string; minDate: string }) {
  const ref = useRef<HTMLFormElement>(null);
  const [state, action] = useResettingAction(logNatureAction, ref);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  return (
    <form ref={ref} action={action} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Day"
          name="occurredOn"
          type="date"
          defaultValue={today}
          max={today}
          min={minDate}
          required
          errors={errors?.occurredOn}
        />
        <FormField
          label="Minutes"
          name="minutes"
          type="number"
          inputMode="numeric"
          min={1}
          max={720}
          required
          errors={errors?.minutes}
        />
      </div>
      <Chips name="setting" legend="Where were you?" options={natureSettings} required errors={errors?.setting} />
      <Chips name="activity" legend="What were you doing?" options={natureActivities} defaultValue="walk" />
      <TextArea
        id="nature-noticed"
        name="noticed"
        label="Something you noticed (optional)"
        max={500}
        placeholder="Birdsong, the smell of cut grass, the light on the water…"
      />
      <Chips name="feeling" legend="How did you feel afterwards? (optional)" options={natureFeelings} />
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Saving…">Log time outside</SubmitButton>
    </form>
  );
}

export function DetoxForm({ today, minDate }: { today: string; minDate: string }) {
  const ref = useRef<HTMLFormElement>(null);
  const [state, action] = useResettingAction(logDetoxAction, ref);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  return (
    <form ref={ref} action={action} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Day"
          name="occurredOn"
          type="date"
          defaultValue={today}
          max={today}
          min={minDate}
          required
          errors={errors?.occurredOn}
        />
        <FormField
          label="Minutes"
          name="minutes"
          type="number"
          inputMode="numeric"
          min={5}
          max={1440}
          step={5}
          required
          errors={errors?.minutes}
        />
      </div>
      <Chips name="kind" legend="What did you take a break from?" options={detoxKinds} required errors={errors?.kind} />
      <TextArea
        id="detox-intention"
        name="intention"
        label="What did you do instead? (optional)"
        max={200}
        placeholder="Read, cooked, went for a walk, talked to a friend…"
      />
      <Chips name="felt" legend="How was it? (optional)" options={detoxFelt} />
      <TextArea id="detox-reflection" name="reflection" label="Anything you noticed? (optional)" max={500} />
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Saving…">Log screen-free time</SubmitButton>
    </form>
  );
}
