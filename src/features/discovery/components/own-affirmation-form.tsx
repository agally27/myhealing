"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { addOwnAffirmationAction } from "../actions";

export function OwnAffirmationForm() {
  const [state, action] = useActionState(addOwnAffirmationAction, null);
  const [length, setLength] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);
  const error = state && !state.ok ? state.fieldErrors?.body?.[0] : undefined;
  return (
    <form ref={formRef} action={action} onReset={() => setLength(0)} className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="own-affirmation">Write your own</Label>
        <Textarea
          id="own-affirmation"
          name="body"
          maxLength={280}
          rows={3}
          placeholder="For example: I am allowed to go at my own pace."
          aria-invalid={error ? true : undefined}
          aria-describedby="own-affirmation-hint"
          onChange={(e) => setLength(e.target.value.length)}
          className="rounded-xl bg-card text-base"
        />
        <p id="own-affirmation-hint" className="text-xs text-muted-foreground">
          {error ?? `Only you can see these. ${length}/280`}
        </p>
      </div>
      <FormMessage state={state && !state.ok && !error ? state : state?.ok ? state : null} />
      <SubmitButton pendingLabel="Adding…">Add to my affirmations</SubmitButton>
    </form>
  );
}
