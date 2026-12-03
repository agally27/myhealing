"use client";

import { useActionState } from "react";
import { FormField } from "@/components/shared/form-field";
import { FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { deleteAccountAction } from "../actions";
import { DELETE_CONFIRMATION } from "../schemas";

export function DeleteAccount() {
  const [state, action] = useActionState(deleteAccountAction, null);
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="destructive">Delete my account</Button>
      </DialogTrigger>
      <DialogContent className="rounded-(--radius)">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl font-normal">Delete your account?</DialogTitle>
          <DialogDescription>
            This permanently removes your profile, preferences, goals and check-ins. It can&apos;t be undone. You may
            want to download your data first.
          </DialogDescription>
        </DialogHeader>
        <form action={action} className="space-y-4">
          <FormField
            label={`Type “${DELETE_CONFIRMATION}” to confirm`}
            name="confirmation"
            autoComplete="off"
            required
            errors={state && !state.ok ? state.fieldErrors?.confirmation : undefined}
          />
          <FormMessage state={state && !state.ok && !state.fieldErrors ? state : null} />
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="ghost">
                Keep my account
              </Button>
            </DialogClose>
            <SubmitButton variant="destructive" pendingLabel="Deleting…">
              Delete permanently
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
