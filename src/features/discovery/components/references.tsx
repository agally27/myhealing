import { ExternalLink } from "lucide-react";
import type { Reference } from "../server/service";

export function References({ references }: { references: Reference[] }) {
  if (references.length === 0) return null;
  return (
    <section aria-labelledby="references-heading" className="space-y-3">
      <h2 id="references-heading" className="font-heading text-xl">
        References
      </h2>
      <ol className="list-decimal space-y-2 pl-5 text-sm">
        {references.map((r) => (
          <li key={r.id}>
            {r.url ? (
              <a
                href={r.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-start gap-1 text-primary hover:underline"
              >
                {r.citation}
                <ExternalLink className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            ) : (
              r.citation
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
