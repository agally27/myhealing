"use client";

import { useActionState } from "react";
import { FormField } from "@/components/shared/form-field";
import { FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ChoiceChips } from "@/features/preferences/components/choice-chips";
import {
  activityLevelOptions,
  aiPermissionScopes,
  allergenOptions,
  contentFormatOptions,
  dailyMinuteOptions,
  dietaryOptions,
  experienceOptions,
  interestOptions,
  preferredActivityOptions,
  preferredTimeOptions,
} from "@/features/preferences/options";
import { isKnownAllergen } from "@/features/preferences/schemas";
import type { Tables } from "@/types/database";
import { updateAiPermissionsAction, updateDetailsAction, updatePreferencesAction } from "../actions";

export function DetailsForm({
  displayName,
  timezone,
  timezones,
}: {
  displayName: string;
  timezone: string;
  timezones: string[];
}) {
  const [state, action] = useActionState(updateDetailsAction, null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  return (
    <form action={action} className="space-y-5">
      <FormField
        label="Name"
        name="displayName"
        defaultValue={displayName}
        maxLength={60}
        required
        errors={errors?.displayName}
      />
      <div className="space-y-2">
        <Label htmlFor="timezone">Timezone</Label>
        <select
          id="timezone"
          name="timezone"
          defaultValue={timezone}
          className="h-11 w-full rounded-xl border border-input bg-card px-4 text-base"
        >
          {timezones.map((tz) => (
            <option key={tz} value={tz}>
              {tz.replaceAll("_", " ")}
            </option>
          ))}
        </select>
        <p className="text-xs text-muted-foreground">Used to decide when your day starts and ends.</p>
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Saving…">Save details</SubmitButton>
    </form>
  );
}

export function PreferencesForm({ prefs }: { prefs: Tables<"user_preferences"> }) {
  const [state, action] = useActionState(updatePreferencesAction, null);
  return (
    <form action={action} className="space-y-10">
      <section className="space-y-6">
        <h2 className="text-xl">Interests</h2>
        <ChoiceChips
          name="interests"
          legend="What you're curious about"
          options={interestOptions}
          defaultValue={prefs.interests}
        />
        <ChoiceChips
          name="contentFormats"
          legend="How you like to learn"
          options={contentFormatOptions}
          defaultValue={prefs.content_formats}
        />
      </section>
      <section className="space-y-6">
        <h2 className="text-xl">Lifestyle</h2>
        <ChoiceChips
          name="activityLevel"
          type="radio"
          legend="Day-to-day activity"
          options={activityLevelOptions}
          defaultValue={prefs.activity_level}
          layout="list"
        />
        <ChoiceChips
          name="preferredTime"
          type="radio"
          legend="Best time for you"
          options={preferredTimeOptions}
          defaultValue={prefs.preferred_time}
        />
        <ChoiceChips
          name="dailyMinutes"
          type="radio"
          legend="Time available most days"
          options={dailyMinuteOptions.map((m) => ({ value: String(m), label: `${m} min` }))}
          defaultValue={prefs.daily_minutes ? String(prefs.daily_minutes) : null}
        />
      </section>
      <section className="space-y-6">
        <h2 className="text-xl">Practice</h2>
        <ChoiceChips
          name="yogaExperience"
          type="radio"
          legend="Yoga experience"
          options={experienceOptions}
          defaultValue={prefs.yoga_experience}
        />
        <ChoiceChips
          name="meditationExperience"
          type="radio"
          legend="Meditation experience"
          options={experienceOptions}
          defaultValue={prefs.meditation_experience}
        />
        <ChoiceChips
          name="preferredActivities"
          legend="Activities you enjoy"
          options={preferredActivityOptions}
          defaultValue={prefs.preferred_activities}
        />
      </section>
      <section className="space-y-6">
        <h2 className="text-xl">Food & nourishment</h2>
        <ChoiceChips
          name="dietaryPreferences"
          legend="Dietary preferences"
          options={dietaryOptions}
          defaultValue={prefs.dietary_preferences}
        />
        <ChoiceChips
          name="allergies"
          legend="Allergies & intolerances"
          hint="We'll never suggest foods that conflict with these."
          options={allergenOptions}
          defaultValue={prefs.allergies}
        />
        <div className="space-y-2">
          <Label htmlFor="allergiesOther">Other allergies (comma separated)</Label>
          <Input
            id="allergiesOther"
            name="allergiesOther"
            maxLength={300}
            defaultValue={prefs.allergies.filter((a) => !isKnownAllergen(a)).join(", ")}
            className="h-11 rounded-xl bg-card px-4 text-base"
          />
        </div>
      </section>
      <div className="sticky bottom-20 z-10 flex flex-col gap-3 rounded-2xl bg-background/90 py-3 backdrop-blur md:bottom-4">
        <FormMessage state={state} />
        <SubmitButton size="lg" pendingLabel="Saving…" className="self-start">
          Save preferences
        </SubmitButton>
      </div>
    </form>
  );
}

export function AiPermissionsForm({ granted }: { granted: string[] }) {
  const [state, action] = useActionState(updateAiPermissionsAction, null);
  return (
    <form action={action} className="space-y-5">
      <ChoiceChips
        name="scopes"
        legend="Allow my AI companion to use"
        options={aiPermissionScopes}
        defaultValue={granted}
        layout="list"
      />
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Saving…">Save AI permissions</SubmitButton>
    </form>
  );
}
