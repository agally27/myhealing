import { CircleAlert, CircleCheck } from "lucide-react";
import type { ActionResult } from "@/lib/action-result";
import { cn } from "@/lib/utils";

/** Renders the top-level outcome of a Server Action. */
export function FormMessage({ state, className }: { state: ActionResult<unknown> | null; className?: string }) {
  if (!state) return null;
  const message = state.ok ? state.message : state.error;
  if (!message) return null;
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={cn(
        "flex items-start gap-2 rounded-xl px-4 py-3 text-sm",
        state.ok ? "bg-accent text-accent-foreground" : "bg-destructive/10 text-destructive",
        className,
      )}
    >
      {state.ok ? (
        <CircleCheck className="mt-0.5 size-4 shrink-0" />
      ) : (
        <CircleAlert className="mt-0.5 size-4 shrink-0" />
      )}
      {message}
    </p>
  );
}
