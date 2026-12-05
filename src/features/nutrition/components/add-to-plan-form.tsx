"use client";

import { CalendarPlus } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { addToPlanAction } from "../actions";
import { mealLabels, type MealType } from "../options";

export function AddToPlanForm({
  recipeId,
  mealTypes,
  defaultServings,
  today,
}: {
  recipeId: string;
  mealTypes: MealType[];
  defaultServings: number;
  today: string;
}) {
  const [date, setDate] = useState(today);
  const [meal, setMeal] = useState<string>(mealTypes[0] ?? "dinner");
  const [servings, setServings] = useState(String(defaultServings));
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="grid gap-4 sm:grid-cols-[1fr_1fr_7rem_auto] sm:items-end"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          const fd = new FormData();
          fd.set("recipeId", recipeId);
          fd.set("date", date);
          fd.set("meal", meal);
          fd.set("servings", servings);
          const res = await addToPlanAction(fd);
          if (res.ok) toast.success(res.message);
          else toast.error(res.error);
        });
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="plan-date">Day</Label>
        <Input id="plan-date" type="date" value={date} min={today} onChange={(e) => setDate(e.target.value)} required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="plan-meal">Meal</Label>
        <Select value={meal} onValueChange={setMeal}>
          <SelectTrigger id="plan-meal" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {mealTypes.map((m) => (
              <SelectItem key={m} value={m}>
                {mealLabels[m]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="plan-servings">Servings</Label>
        <Select value={servings} onValueChange={setServings}>
          <SelectTrigger id="plan-servings" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Array.from({ length: 8 }, (_, i) => String(i + 1)).map((n) => (
              <SelectItem key={n} value={n}>
                {n}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Button type="submit" disabled={pending}>
        <CalendarPlus aria-hidden="true" /> {pending ? "Adding…" : "Add to plan"}
      </Button>
    </form>
  );
}
