"use client";

import { Lock } from "lucide-react";
import { useActionState, useRef, useState } from "react";
import { FormField } from "@/components/shared/form-field";
import { FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { scales } from "@/features/checkins/scales";
import { cn } from "@/lib/utils";
import { saveEntryAction } from "../actions";
import { entryTypes, type EntryType } from "../entry-types";
import { DictationButton } from "./dictation-button";

export type EntryFormValues = {
  id?: string;
  entry_date: string;
  entry_type: string;
  title: string | null;
  body: string;
  mood: number | null;
  is_private: boolean;
  tags: string[];
};

const moodSteps = scales.find((s) => s.key === "mood")!.steps;

export function EntryForm({ entry, today, minDate }: { entry?: EntryFormValues; today: string; minDate: string }) {
  const [state, action] = useActionState(saveEntryAction, null);
  const [type, setType] = useState<EntryType>((entry?.entry_type as EntryType) ?? "free");
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  const prompt = entryTypes.find((t) => t.value === type)?.prompt;

  function appendDictation(text: string) {
    const el = bodyRef.current;
    if (!el) return;
    el.value = el.value ? `${el.value.replace(/\s+$/, "")} ${text}` : text;
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }

  return (
    <form action={action} className="space-y-6">
      {entry?.id ? <input type="hidden" name="entryId" value={entry.id} /> : null}

      <fieldset className="space-y-3">
        <legend className="text-base font-semibold">What kind of entry?</legend>
        <div className="flex flex-wrap gap-2">
          {entryTypes.map((t) => (
            <label
              key={t.value}
              className="cursor-pointer rounded-full border border-border bg-card px-3.5 py-1.5 text-sm font-semibold transition-colors hover:border-primary/50 has-checked:border-primary has-checked:bg-accent has-checked:text-accent-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
            >
              <input
                type="radio"
                name="entryType"
                value={t.value}
                checked={type === t.value}
                onChange={() => setType(t.value)}
                className="sr-only"
              />
              {t.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
        <FormField
          label="Title (optional)"
          name="title"
          defaultValue={entry?.title ?? ""}
          maxLength={160}
          errors={errors?.title}
        />
        <FormField
          label="Date"
          name="entryDate"
          type="date"
          defaultValue={entry?.entry_date ?? today}
          max={today}
          min={minDate}
          required
          errors={errors?.entryDate}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="entry-body">Your entry</Label>
        {prompt ? (
          <p id="entry-prompt" className="font-hand text-xl text-warm-foreground">
            {prompt}
          </p>
        ) : null}
        <Textarea
          id="entry-body"
          ref={bodyRef}
          name="body"
          defaultValue={entry?.body ?? ""}
          required
          maxLength={20000}
          rows={12}
          aria-describedby="entry-prompt"
          aria-invalid={errors?.body ? true : undefined}
          className="min-h-64 rounded-xl bg-card p-4 text-base leading-relaxed"
        />
        {errors?.body ? <p className="text-sm text-destructive">{errors.body[0]}</p> : null}
        <DictationButton onText={appendDictation} />
      </div>

      <fieldset className="space-y-3">
        <legend className="text-base font-semibold">How are you feeling? (optional)</legend>
        <div className="flex flex-wrap gap-2">
          <label className="cursor-pointer rounded-full border border-border bg-card px-3.5 py-1.5 text-sm font-semibold has-checked:border-primary has-checked:bg-accent has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
            <input type="radio" name="mood" value="" defaultChecked={!entry?.mood} className="sr-only" />
            Skip
          </label>
          {moodSteps.map((label, i) => (
            <label
              key={label}
              className={cn(
                "cursor-pointer rounded-full border border-border bg-card px-3.5 py-1.5 text-sm font-semibold transition-colors hover:border-primary/50",
                "has-checked:border-primary has-checked:bg-accent has-checked:text-accent-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
              )}
            >
              <input
                type="radio"
                name="mood"
                value={i + 1}
                defaultChecked={entry?.mood === i + 1}
                className="sr-only"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <FormField
        label="Tags (optional)"
        name="tags"
        defaultValue={entry?.tags.join(", ") ?? ""}
        placeholder="e.g. family, work, nature"
        hint="Separate tags with commas. Up to 10."
        errors={errors?.tags}
      />

      <div className="flex items-start gap-3 rounded-2xl bg-muted/60 p-4">
        <Switch id="entry-private" name="isPrivate" defaultChecked={entry?.is_private ?? false} className="mt-0.5" />
        <div className="space-y-1">
          <Label htmlFor="entry-private" className="flex items-center gap-1.5">
            <Lock className="size-4" aria-hidden="true" /> Keep this entry private
          </Label>
          <p className="text-sm text-muted-foreground">
            Private entries are never shared with your AI companion or used for insights, even if you allow journal
            access. Only you can ever read your journal.
          </p>
        </div>
      </div>

      <FormMessage state={state && !state.ok ? state : null} />
      <SubmitButton size="lg" pendingLabel="Saving…">
        {entry?.id ? "Save changes" : "Save entry"}
      </SubmitButton>
    </form>
  );
}
