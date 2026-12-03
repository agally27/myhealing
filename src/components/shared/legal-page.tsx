import { TriangleAlert } from "lucide-react";

export function LegalPage({
  title,
  updated,
  draft,
  children,
}: {
  title: string;
  updated: string;
  draft?: boolean;
  children: React.ReactNode;
}) {
  return (
    <main className="mx-auto max-w-3xl px-5 py-12 sm:py-16">
      <h1 className="text-4xl sm:text-5xl">{title}</h1>
      <p className="mt-3 text-sm text-muted-foreground">Last updated {updated}</p>
      {draft ? (
        <p role="note" className="mt-6 flex gap-2 rounded-xl bg-surface-terracotta px-4 py-3 text-sm">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warm-foreground" aria-hidden="true" />
          Draft pending legal review. This document describes how the service currently works but has not yet been
          approved by a legal professional.
        </p>
      ) : null}
      <div className="mt-10 space-y-6 leading-relaxed [&_h2]:mt-10 [&_h2]:text-2xl [&_li]:ml-5 [&_li]:list-disc [&_p]:text-muted-foreground [&_ul]:space-y-2 [&_ul]:text-muted-foreground">
        {children}
      </div>
    </main>
  );
}
