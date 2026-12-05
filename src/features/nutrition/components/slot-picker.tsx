"use client";

import { Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { addToPlanAction } from "../actions";
import { mealLabels, type MealType } from "../options";

export type SlotOption = { id: string; title: string; minutes: number; servings: number };

/** Choose a recipe for one empty slot. Only recipes that are safe for the member are offered. */
export function SlotPicker({
  date,
  dayLabel,
  meal,
  options,
}: {
  date: string;
  dayLabel: string;
  meal: MealType;
  options: SlotOption[];
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const label = `${mealLabels[meal].toLowerCase()} on ${dayLabel}`;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-muted-foreground" aria-label={`Add ${label}`}>
          <Plus aria-hidden="true" /> Add
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Choose {label}</DialogTitle>
          <DialogDescription>Only recipes that suit your allergies and diet are shown.</DialogDescription>
        </DialogHeader>
        {options.length === 0 ? (
          <p className="text-sm text-muted-foreground">No suitable recipes for this meal yet.</p>
        ) : (
          <ul className="max-h-80 space-y-2 overflow-y-auto">
            {options.map((o) => (
              <li key={o.id}>
                <Button
                  variant="outline"
                  className="h-auto w-full justify-between gap-3 py-2.5 text-left whitespace-normal"
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      const fd = new FormData();
                      fd.set("recipeId", o.id);
                      fd.set("date", date);
                      fd.set("meal", meal);
                      fd.set("servings", String(o.servings));
                      const res = await addToPlanAction(fd);
                      if (res.ok) {
                        toast.success(res.message);
                        setOpen(false);
                      } else toast.error(res.error);
                    })
                  }
                >
                  <span>{o.title}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{o.minutes} min</span>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
