import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { routes } from "@/lib/routes";
import { type ContextScope, contextScopeLabels } from "../context";

const allScopes = Object.keys(contextScopeLabels) as ContextScope[];

/** "What I can see": the member's current AI permissions, in plain language. */
export function SharingPanel({
  granted,
  allowance,
}: {
  granted: ContextScope[];
  allowance?: { used: number; limit: number };
}) {
  return (
    <section
      aria-labelledby="sharing-heading"
      className="space-y-3 rounded-(--radius) border border-border p-4 text-sm"
    >
      <h2 id="sharing-heading" className="font-semibold">
        What your companion can see
      </h2>
      <ul className="space-y-1.5">
        {allScopes.map((scope) => {
          const on = granted.includes(scope);
          const Icon = on ? Eye : EyeOff;
          return (
            <li key={scope} className={on ? undefined : "text-muted-foreground"}>
              <span className="flex items-start gap-2">
                <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>
                  {contextScopeLabels[scope]}
                  <span className="sr-only">{on ? " — shared" : " — not shared"}</span>
                </span>
              </span>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted-foreground">
        Change this any time in{" "}
        <Link href={routes.profilePrivacy} className="font-semibold text-primary hover:underline">
          Privacy & AI
        </Link>
        . Private journal entries are never shared.
      </p>
      {allowance ? (
        <p className="text-xs text-muted-foreground">
          {Math.max(allowance.limit - allowance.used, 0)} of {allowance.limit} AI requests left in the last 24 hours.
        </p>
      ) : null}
    </section>
  );
}
