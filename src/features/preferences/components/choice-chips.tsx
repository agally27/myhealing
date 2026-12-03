import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

type ChipOption = { value: string; label: string; description?: string };

/**
 * Accessible chip selector built on native checkboxes/radios, so it works
 * with plain <form> submission and FormData (no client state required).
 */
export function ChoiceChips({
  name,
  legend,
  hint,
  options,
  defaultValue,
  type = "checkbox",
  layout = "wrap",
}: {
  name: string;
  legend: string;
  hint?: string;
  options: readonly ChipOption[];
  defaultValue?: readonly string[] | string | null;
  type?: "checkbox" | "radio";
  layout?: "wrap" | "list";
}) {
  const selected = new Set(Array.isArray(defaultValue) ? defaultValue : defaultValue ? [defaultValue] : []);
  return (
    <fieldset className="space-y-3">
      <legend className="text-base font-semibold">{legend}</legend>
      {hint ? <p className="-mt-1 text-sm text-muted-foreground">{hint}</p> : null}
      <div className={cn(layout === "wrap" ? "flex flex-wrap gap-2" : "grid gap-2 sm:grid-cols-2")}>
        {type === "radio" ? (
          // Allows clearing an optional single choice.
          <input
            type="radio"
            name={name}
            value=""
            defaultChecked={selected.size === 0}
            className="hidden"
            aria-hidden="true"
            tabIndex={-1}
          />
        ) : null}
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              "group relative flex cursor-pointer items-center gap-2 border border-border bg-card text-sm font-semibold transition-all select-none",
              "hover:border-primary/50 has-checked:border-primary has-checked:bg-accent has-checked:text-accent-foreground",
              "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
              layout === "wrap" ? "rounded-full px-4 py-2.5" : "items-start rounded-2xl px-4 py-3.5",
            )}
          >
            <input
              type={type}
              name={name}
              value={option.value}
              defaultChecked={selected.has(option.value)}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className={cn(
                "flex size-4 shrink-0 items-center justify-center rounded-full border border-muted-foreground/40 transition-colors",
                "peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground",
                layout === "list" && "mt-0.5",
              )}
            >
              <Check className="size-3 opacity-0 transition-opacity group-has-checked:opacity-100" strokeWidth={3} />
            </span>
            <span className="space-y-0.5">
              <span className="block">{option.label}</span>
              {option.description ? (
                <span className="block text-xs font-normal text-muted-foreground">{option.description}</span>
              ) : null}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
