import { FlaskConical, ScrollText } from "lucide-react";
import { cn } from "@/lib/utils";
import { evidenceInfo, type EvidenceLevel } from "../options";

/** Evidence level as icon + words (never colour alone). */
export function EvidenceBadge({ level, className }: { level: EvidenceLevel; className?: string }) {
  const Icon = level === "traditional" ? ScrollText : FlaskConical;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-border bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground",
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {evidenceInfo[level].label}
    </span>
  );
}

/** A labelled panel explaining what the level means. */
export function EvidencePanel({ level, children }: { level: EvidenceLevel; children?: React.ReactNode }) {
  return (
    <section
      aria-labelledby="evidence-heading"
      className="space-y-3 rounded-(--radius) border border-border bg-card p-5"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="evidence-heading" className="font-heading text-xl">
          What the evidence says
        </h2>
        <EvidenceBadge level={level} />
      </div>
      <p className="text-sm text-muted-foreground">{evidenceInfo[level].description}</p>
      {children}
    </section>
  );
}
