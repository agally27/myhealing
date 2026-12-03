import { HeartHandshake } from "lucide-react";
import { cn } from "@/lib/utils";

/** UK support signposting. Shown wherever someone may be struggling. */
export const ukSupportLines = [
  { name: "Samaritans", detail: "Call 116 123 — free, any time, day or night", href: "tel:116123" },
  { name: "Shout", detail: "Text SHOUT to 85258 — free, 24/7 text support", href: "sms:85258?body=SHOUT" },
  { name: "NHS 111", detail: "Urgent help that isn't an emergency", href: "tel:111" },
  { name: "Emergency", detail: "If you or someone else is in immediate danger, call 999", href: "tel:999" },
] as const;

export function SupportResources({ className, intro }: { className?: string; intro?: React.ReactNode }) {
  return (
    <aside
      aria-label="Support if you're struggling"
      className={cn("space-y-3 rounded-2xl bg-surface-terracotta p-4 text-sm sm:p-5", className)}
    >
      <p className="flex items-start gap-2 font-semibold">
        <HeartHandshake className="mt-0.5 size-4 shrink-0 text-warm-foreground" aria-hidden="true" />
        {intro ?? "It sounds like today is heavy. You don't have to carry it alone."}
      </p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {ukSupportLines.map((line) => (
          <li key={line.name}>
            <a href={line.href} className="block rounded-xl bg-card/70 px-3 py-2 transition-colors hover:bg-card">
              <span className="font-semibold">{line.name}</span>
              <span className="block text-xs text-muted-foreground">{line.detail}</span>
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}
