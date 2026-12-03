"use client";

import { ArrowLeft } from "lucide-react";
import { useState, useSyncExternalStore, useTransition } from "react";
import { FormField } from "@/components/shared/form-field";
import { FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import type { ActionResult } from "@/lib/action-result";
import { ChoiceChips } from "@/features/preferences/components/choice-chips";
import {
  activityLevelOptions,
  aiPermissionScopes,
  allergenOptions,
  contentFormatOptions,
  dailyMinuteOptions,
  dietaryOptions,
  experienceOptions,
  goalTemplates,
  interestOptions,
  preferredActivityOptions,
  preferredTimeOptions,
} from "@/features/preferences/options";
import { isKnownAllergen } from "@/features/preferences/schemas";
import { completeOnboardingAction, saveOnboardingStepAction } from "../actions";
import { onboardingSteps, type OnboardingStep } from "../steps";

type Values = Record<string, string | string[] | null>;

export type OnboardingInitial = {
  displayName: string;
  timezone: string;
  goals: string[];
  interests: string[];
  activityLevel: string | null;
  preferredTime: string | null;
  dailyMinutes: string | null;
  yogaExperience: string | null;
  meditationExperience: string | null;
  preferredActivities: string[];
  dietaryPreferences: string[];
  allergies: string[];
  contentFormats: string[];
  scopes: string[];
};

const STEP_COPY: Record<OnboardingStep, { title: string; description: string }> = {
  welcome: {
    title: "Welcome to myhealing",
    description: "Let's shape this space around you. Every question is optional.",
  },
  goals: {
    title: "What would you like to nurture?",
    description: "Choose as many as feel right. You can change these any time.",
  },
  interests: {
    title: "What are you curious about?",
    description: "We'll use this to suggest practices and reading you might enjoy.",
  },
  lifestyle: {
    title: "How do your days usually look?",
    description: "So suggestions fit your life, not the other way round.",
  },
  experience: { title: "Your practice so far", description: "There's no right answer — beginners are very welcome." },
  nutrition: {
    title: "Food & nourishment",
    description: "We'll always respect these when suggesting recipes or meal ideas.",
  },
  content: { title: "How do you like to learn?", description: "Pick the formats you enjoy most." },
  privacy: {
    title: "Your AI companion & privacy",
    description:
      "Choose what your AI companion may use to personalise its guidance. Everything is off unless you switch it on, and you can change this at any time in Profile.",
  },
};

const STEP_ARRAY_KEYS: Record<OnboardingStep, string[]> = {
  welcome: [],
  goals: ["goals"],
  interests: ["interests"],
  lifestyle: [],
  experience: ["preferredActivities"],
  nutrition: ["dietaryPreferences", "allergies"],
  content: ["contentFormats"],
  privacy: ["scopes"],
};

const subscribe = () => () => {};
const browserTimezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export function OnboardingFlow({ initial }: { initial: OnboardingInitial }) {
  const [index, setIndex] = useState(0);
  const [values, setValues] = useState<Values>(initial);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [finishing, startFinishing] = useTransition();
  const timezone = useSyncExternalStore(subscribe, browserTimezone, () => initial.timezone);

  const step = onboardingSteps[index];
  const isLast = index === onboardingSteps.length - 1;
  const copy = STEP_COPY[step];
  const get = (k: string) => values[k] as string | null;
  const getAll = (k: string) => (values[k] as string[] | undefined) ?? [];

  function advance() {
    setResult(null);
    if (isLast) startFinishing(() => completeOnboardingAction());
    else setIndex((i) => i + 1);
  }

  async function submit(formData: FormData) {
    const res = await saveOnboardingStepAction(step, null, formData);
    if (!res.ok) {
      setResult(res);
      return;
    }
    // Remember what was saved so "Back" shows it. Multi-selects that were fully
    // cleared are absent from FormData, so reset this step's array keys first.
    const next: Values = Object.fromEntries(STEP_ARRAY_KEYS[step].map((k) => [k, []]));
    for (const key of new Set(formData.keys())) {
      const all = formData.getAll(key).map(String);
      next[key] = STEP_ARRAY_KEYS[step].includes(key) ? all : all[0];
    }
    setValues((v) => ({ ...v, ...next }));
    advance();
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Previous step"
          disabled={index === 0}
          onClick={() => {
            setResult(null);
            setIndex((i) => Math.max(0, i - 1));
          }}
        >
          <ArrowLeft />
        </Button>
        <Progress
          value={((index + 1) / onboardingSteps.length) * 100}
          className="h-1.5 flex-1"
          aria-label="Onboarding progress"
        />
        <span className="w-12 text-right text-sm text-muted-foreground tabular-nums">
          {index + 1}/{onboardingSteps.length}
        </span>
      </div>

      <div key={step} className="animate-rise-in space-y-2">
        <h1 className="text-3xl sm:text-4xl">{copy.title}</h1>
        <p className="text-muted-foreground">{copy.description}</p>
      </div>

      <form key={`form-${step}`} action={submit} className="animate-rise-in space-y-8" noValidate>
        {step === "welcome" ? (
          <>
            <FormField
              label="What should we call you?"
              name="displayName"
              defaultValue={get("displayName") ?? ""}
              maxLength={60}
              required
              errors={result && !result.ok ? result.fieldErrors?.displayName : undefined}
            />
            <input type="hidden" name="timezone" value={timezone} />
            <p className="text-sm text-muted-foreground">
              We&apos;ll use your timezone (<span className="font-semibold">{timezone}</span>) so your days line up with
              your life.
            </p>
          </>
        ) : null}

        {step === "goals" ? (
          <ChoiceChips
            name="goals"
            legend="Your intentions"
            options={goalTemplates}
            defaultValue={getAll("goals")}
            layout="list"
          />
        ) : null}

        {step === "interests" ? (
          <ChoiceChips
            name="interests"
            legend="Interests"
            options={interestOptions}
            defaultValue={getAll("interests")}
          />
        ) : null}

        {step === "lifestyle" ? (
          <>
            <ChoiceChips
              name="activityLevel"
              type="radio"
              legend="Day-to-day activity"
              options={activityLevelOptions}
              defaultValue={get("activityLevel")}
              layout="list"
            />
            <ChoiceChips
              name="preferredTime"
              type="radio"
              legend="When do you have time for yourself?"
              options={preferredTimeOptions}
              defaultValue={get("preferredTime")}
            />
            <ChoiceChips
              name="dailyMinutes"
              type="radio"
              legend="How much time could you give most days?"
              options={dailyMinuteOptions.map((m) => ({ value: String(m), label: `${m} min` }))}
              defaultValue={get("dailyMinutes")}
            />
          </>
        ) : null}

        {step === "experience" ? (
          <>
            <ChoiceChips
              name="yogaExperience"
              type="radio"
              legend="Yoga"
              options={experienceOptions}
              defaultValue={get("yogaExperience")}
            />
            <ChoiceChips
              name="meditationExperience"
              type="radio"
              legend="Meditation"
              options={experienceOptions}
              defaultValue={get("meditationExperience")}
            />
            <ChoiceChips
              name="preferredActivities"
              legend="Activities you enjoy"
              options={preferredActivityOptions}
              defaultValue={getAll("preferredActivities")}
            />
          </>
        ) : null}

        {step === "nutrition" ? (
          <>
            <ChoiceChips
              name="dietaryPreferences"
              legend="Dietary preferences"
              options={dietaryOptions}
              defaultValue={getAll("dietaryPreferences")}
            />
            <ChoiceChips
              name="allergies"
              legend="Allergies & intolerances"
              hint="We'll never suggest foods that conflict with these."
              options={allergenOptions}
              defaultValue={getAll("allergies")}
            />
            <div className="space-y-2">
              <Label htmlFor="allergiesOther">Anything else? (comma separated)</Label>
              <Input
                id="allergiesOther"
                name="allergiesOther"
                maxLength={300}
                placeholder="e.g. kiwi, strawberries"
                defaultValue={
                  get("allergiesOther") ??
                  getAll("allergies")
                    .filter((a) => !isKnownAllergen(a))
                    .join(", ")
                }
                className="h-11 rounded-xl bg-card px-4 text-base"
              />
            </div>
          </>
        ) : null}

        {step === "content" ? (
          <ChoiceChips
            name="contentFormats"
            legend="Formats"
            options={contentFormatOptions}
            defaultValue={getAll("contentFormats")}
          />
        ) : null}

        {step === "privacy" ? (
          <ChoiceChips
            name="scopes"
            legend="Allow my AI companion to use"
            options={aiPermissionScopes}
            defaultValue={getAll("scopes")}
            layout="list"
          />
        ) : null}

        <FormMessage state={result} />

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Button type="button" variant="ghost" onClick={advance} disabled={finishing}>
            {isLast ? "Skip and finish" : "Skip for now"}
          </Button>
          <SubmitButton size="lg" disabled={finishing} pendingLabel="Saving…">
            {isLast ? "Finish" : "Continue"}
          </SubmitButton>
        </div>
      </form>
    </div>
  );
}
