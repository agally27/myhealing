"use client";

import { Archive, Check, RotateCcw, Trash2 } from "lucide-react";
import { useActionState, useOptimistic, useRef, useTransition } from "react";
import { toast } from "sonner";
import { FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { createGoalAction, deleteGoalAction, setGoalStatusAction } from "../actions";

export type GoalItem = { id: string; title: string; category: string; status: string };

export function GoalList({ goals, manage = false }: { goals: GoalItem[]; manage?: boolean }) {
  const [optimistic, applyOptimistic] = useOptimistic(
    goals,
    (current, change: { id: string; status: string | null }) =>
      change.status === null
        ? current.filter((g) => g.id !== change.id)
        : current.map((g) => (g.id === change.id ? { ...g, status: change.status! } : g)),
  );
  const [, startTransition] = useTransition();

  function mutate(goalId: string, status: GoalItem["status"] | null) {
    startTransition(async () => {
      applyOptimistic({ id: goalId, status });
      const fd = new FormData();
      fd.set("goalId", goalId);
      let res;
      if (status === null) {
        res = await deleteGoalAction(fd);
      } else {
        fd.set("status", status);
        res = await setGoalStatusAction(fd);
      }
      if (!res.ok) toast.error(res.error);
    });
  }

  if (optimistic.length === 0) return null;

  return (
    <ul className="space-y-2">
      {optimistic.map((goal) => {
        const done = goal.status === "completed";
        return (
          <li key={goal.id} className="flex items-center gap-3 rounded-2xl bg-muted/60 px-3 py-2.5">
            <button
              type="button"
              onClick={() => mutate(goal.id, done ? "active" : "completed")}
              aria-pressed={done}
              aria-label={done ? `Mark "${goal.title}" as not done` : `Mark "${goal.title}" as achieved`}
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-primary/50 transition-colors",
                done && "border-primary bg-primary text-primary-foreground",
              )}
            >
              {done ? <Check className="size-4" strokeWidth={3} /> : null}
            </button>
            <span className={cn("flex-1 text-sm font-semibold", done && "text-muted-foreground line-through")}>
              {goal.title}
            </span>
            {manage ? (
              <span className="flex gap-1">
                {goal.status === "archived" ? (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Restore "${goal.title}"`}
                    onClick={() => mutate(goal.id, "active")}
                  >
                    <RotateCcw />
                  </Button>
                ) : (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Archive "${goal.title}"`}
                    onClick={() => mutate(goal.id, "archived")}
                  >
                    <Archive />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Delete "${goal.title}"`}
                  onClick={() => mutate(goal.id, null)}
                >
                  <Trash2 />
                </Button>
              </span>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

export function AddGoalForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action] = useActionState(
    async (prev: Awaited<ReturnType<typeof createGoalAction>> | null, fd: FormData) => {
      const res = await createGoalAction(prev, fd);
      if (res.ok) formRef.current?.reset();
      return res;
    },
    null,
  );
  return (
    <form ref={formRef} action={action} className="space-y-2">
      <div className="flex gap-2">
        <label htmlFor="new-goal" className="sr-only">
          New goal
        </label>
        <Input
          id="new-goal"
          name="title"
          placeholder="Add a goal, e.g. Walk outside at lunch"
          maxLength={120}
          required
          className="h-10 rounded-full bg-card px-4"
        />
        <SubmitButton variant="secondary" pendingLabel="Adding…">
          Add
        </SubmitButton>
      </div>
      {state && !state.ok ? <FormMessage state={state} /> : null}
    </form>
  );
}
