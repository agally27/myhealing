"use client";

import { ShoppingBasket, Sparkles, Trash2, Wand2, X } from "lucide-react";
import { useActionState, useTransition } from "react";
import { toast } from "sonner";
import { FormMessage } from "@/components/shared/form-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { clearWeekAction, createShoppingListAction, fillWeekAction, removePlanItemAction } from "../actions";
import { mealLabels, mealTypes } from "../options";

export function RemoveMealButton({ id, title }: { id: string; title: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      disabled={pending}
      aria-label={`Remove ${title}`}
      onClick={() =>
        startTransition(async () => {
          const fd = new FormData();
          fd.set("id", id);
          const res = await removePlanItemAction(fd);
          if (!res.ok) toast.error(res.error);
        })
      }
    >
      <X aria-hidden="true" />
    </Button>
  );
}

/** Fill empty slots with the rule-based planner or with the companion. */
export function FillWeekForm({ week, aiAvailable }: { week: string; aiAvailable: boolean }) {
  const [state, action, pending] = useActionState(fillWeekAction, null);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="week" value={week} />
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">Which meals?</legend>
        <div className="flex flex-wrap gap-2">
          {mealTypes.map((m) => (
            <label
              key={m}
              className="cursor-pointer rounded-full border border-border bg-card px-3.5 py-1.5 text-sm font-semibold transition-colors hover:border-primary/50 has-checked:border-primary has-checked:bg-accent has-checked:text-accent-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
            >
              <input type="checkbox" name="meals" value={m} defaultChecked={m !== "snack"} className="sr-only" />
              {mealLabels[m]}
            </label>
          ))}
        </div>
      </fieldset>
      {aiAvailable ? (
        <div className="space-y-2">
          <Label htmlFor="plan-note">Anything for your companion to bear in mind? (optional)</Label>
          <Input
            id="plan-note"
            name="note"
            maxLength={300}
            placeholder="For example: quick dinners on weekdays, batch cook on Sunday"
          />
          <p className="text-xs text-muted-foreground">
            Your companion only sees recipes that already suit your allergies and diet, and this note. Never your
            allergies, diary or other data.
          </p>
        </div>
      ) : null}
      <FormMessage state={state} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" name="mode" value="rules" disabled={pending}>
          <Wand2 aria-hidden="true" /> {pending ? "Planning…" : "Fill the gaps"}
        </Button>
        {aiAvailable ? (
          <Button type="submit" name="mode" value="companion" variant="secondary" disabled={pending}>
            <Sparkles aria-hidden="true" /> Plan with your companion
          </Button>
        ) : null}
      </div>
    </form>
  );
}

export function WeekActions({ week, hasMeals }: { week: string; hasMeals: boolean }) {
  const [pending, startTransition] = useTransition();
  const run = (fn: (fd: FormData) => Promise<{ ok: boolean; error?: string; message?: string } | void>) =>
    startTransition(async () => {
      const fd = new FormData();
      fd.set("week", week);
      const res = await fn(fd);
      if (res && !res.ok) toast.error(res.error);
      else if (res?.message) toast.success(res.message);
    });
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" disabled={!hasMeals || pending} onClick={() => run(createShoppingListAction)}>
        <ShoppingBasket aria-hidden="true" /> Make a shopping list
      </Button>
      <Button variant="ghost" disabled={!hasMeals || pending} onClick={() => run(clearWeekAction)}>
        <Trash2 aria-hidden="true" /> Clear week
      </Button>
    </div>
  );
}
