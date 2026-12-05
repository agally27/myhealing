"use client";

import { useActionState, useState } from "react";
import { ActionButton } from "@/components/shared/action-button";
import { FormField } from "@/components/shared/form-field";
import { FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Button } from "@/components/ui/button";
import { deleteMemberAction, setRoleAction } from "../actions";

type Props = { id: string; email: string; roles: ("admin" | "editor")[]; isSelf: boolean };

export function MemberControls({ id, email, roles, isSelf }: Props) {
  const [confirming, setConfirming] = useState(false);
  const [state, action] = useActionState(deleteMemberAction, null);
  const isEditor = roles.includes("editor");
  const isAdmin = roles.includes("admin");
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <ActionButton
          size="sm"
          variant="outline"
          action={setRoleAction}
          fields={{ userId: id, role: "editor", granted: String(!isEditor) }}
          aria-label={`${isEditor ? "Remove editor role from" : "Make editor:"} ${email}`}
        >
          {isEditor ? "Remove editor" : "Make editor"}
        </ActionButton>
        {!isSelf ? (
          <ActionButton
            size="sm"
            variant="outline"
            action={setRoleAction}
            fields={{ userId: id, role: "admin", granted: String(!isAdmin) }}
            confirm={isAdmin ? undefined : `Make ${email} an administrator? Admins can manage every account.`}
            aria-label={`${isAdmin ? "Remove admin role from" : "Make admin:"} ${email}`}
          >
            {isAdmin ? "Remove admin" : "Make admin"}
          </ActionButton>
        ) : null}
        {!isSelf && !isAdmin ? (
          <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setConfirming((v) => !v)}>
            Delete account…
          </Button>
        ) : null}
      </div>
      {confirming ? (
        <form action={action} className="space-y-3 rounded-xl border border-destructive/40 p-4">
          <input type="hidden" name="userId" value={id} />
          <p className="text-sm">
            This permanently deletes the account and all of its data (journal, moods, sleep, companion conversations,
            photos). Use it only for a verified erasure request. It can’t be undone.
          </p>
          <FormField
            label={`Type ${email} to confirm`}
            name="confirmEmail"
            autoComplete="off"
            required
            errors={state && !state.ok ? state.fieldErrors?.confirmEmail : undefined}
          />
          <FormMessage state={state} />
          <SubmitButton variant="destructive" pendingLabel="Deleting…">
            Delete account permanently
          </SubmitButton>
        </form>
      ) : null}
    </div>
  );
}
