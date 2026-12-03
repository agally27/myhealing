"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { FormField } from "@/components/shared/form-field";
import { FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import type { ActionResult } from "@/lib/action-result";
import { routes } from "@/lib/routes";
import { forgotPasswordAction, magicLinkAction, resetPasswordAction, signInAction, signUpAction } from "../actions";

const fieldErrors = (state: ActionResult | null) => (state && !state.ok ? state.fieldErrors : undefined);

export function SignInForm({ next }: { next?: string }) {
  const [mode, setMode] = useState<"password" | "magic">("password");
  const [passwordState, passwordAction] = useActionState(signInAction, null);
  const [magicState, magicAction] = useActionState(magicLinkAction, null);

  if (mode === "magic") {
    return (
      <form action={magicAction} className="space-y-5" noValidate>
        <input type="hidden" name="next" value={next ?? ""} />
        <FormField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          errors={fieldErrors(magicState)?.email}
        />
        <FormMessage state={magicState} />
        <SubmitButton size="lg" className="w-full" pendingLabel="Sending link…">
          Email me a sign-in link
        </SubmitButton>
        <Button type="button" variant="link" className="w-full" onClick={() => setMode("password")}>
          Use my password instead
        </Button>
      </form>
    );
  }

  return (
    <form action={passwordAction} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next ?? ""} />
      <FormField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        errors={fieldErrors(passwordState)?.email}
      />
      <div className="space-y-2">
        <FormField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          errors={fieldErrors(passwordState)?.password}
        />
        <Link href={routes.forgotPassword} className="text-sm font-semibold text-primary hover:underline">
          Forgotten your password?
        </Link>
      </div>
      <FormMessage state={passwordState} />
      <SubmitButton size="lg" className="w-full" pendingLabel="Signing in…">
        Sign in
      </SubmitButton>
      <Button type="button" variant="link" className="w-full" onClick={() => setMode("magic")}>
        Email me a sign-in link instead
      </Button>
    </form>
  );
}

export function SignUpForm() {
  const [state, action] = useActionState(signUpAction, null);
  const errors = fieldErrors(state);

  if (state?.ok) return <FormMessage state={state} />;

  return (
    <form action={action} className="space-y-5" noValidate>
      <FormField
        label="What should we call you?"
        name="displayName"
        autoComplete="given-name"
        required
        maxLength={60}
        errors={errors?.displayName}
      />
      <FormField label="Email" name="email" type="email" autoComplete="email" required errors={errors?.email} />
      <FormField
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        hint="At least 10 characters, with a letter and a number."
        errors={errors?.password}
      />
      <div className="space-y-2">
        <div className="flex items-start gap-3">
          <Checkbox
            id="acceptTerms"
            name="acceptTerms"
            aria-invalid={Boolean(errors?.acceptTerms) || undefined}
            className="mt-0.5"
          />
          <Label htmlFor="acceptTerms" className="block text-sm leading-relaxed font-normal text-muted-foreground">
            I agree to the{" "}
            <Link href={routes.legalTerms} className="font-semibold text-primary underline-offset-2 hover:underline">
              terms
            </Link>{" "}
            and{" "}
            <Link href={routes.legalPrivacy} className="font-semibold text-primary underline-offset-2 hover:underline">
              privacy notice
            </Link>
            , and understand myhealing supports wellbeing but is{" "}
            <Link
              href={routes.legalDisclaimer}
              className="font-semibold text-primary underline-offset-2 hover:underline"
            >
              not medical care
            </Link>
            .
          </Label>
        </div>
        {errors?.acceptTerms ? <p className="text-sm text-destructive">{errors.acceptTerms[0]}</p> : null}
      </div>
      <FormMessage state={state} />
      <SubmitButton size="lg" className="w-full" pendingLabel="Creating your space…">
        Begin my journey
      </SubmitButton>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action] = useActionState(forgotPasswordAction, null);
  return (
    <form action={action} className="space-y-5" noValidate>
      <FormField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        errors={fieldErrors(state)?.email}
      />
      <FormMessage state={state} />
      <SubmitButton size="lg" className="w-full" pendingLabel="Sending…">
        Send reset link
      </SubmitButton>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action] = useActionState(resetPasswordAction, null);
  const errors = fieldErrors(state);
  return (
    <form action={action} className="space-y-5" noValidate>
      <FormField
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        hint="At least 10 characters, with a letter and a number."
        errors={errors?.password}
      />
      <FormField
        label="Confirm new password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        required
        errors={errors?.confirmPassword}
      />
      <FormMessage state={state} />
      <SubmitButton size="lg" className="w-full" pendingLabel="Saving…">
        Save new password
      </SubmitButton>
    </form>
  );
}
