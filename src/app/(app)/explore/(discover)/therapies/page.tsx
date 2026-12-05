import { Leaf } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { EvidenceBadge } from "@/features/discovery/components/evidence-badge";
import { SaveButton } from "@/features/discovery/components/save-button";
import { evidenceInfo, evidenceLevels, isOneOf } from "@/features/discovery/options";
import { listTherapies, savedIds } from "@/features/discovery/server/service";
import { routes, therapyPath } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Natural therapies" };

export default function TherapiesPage({ searchParams }: PageProps<"/explore/therapies">) {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Discover"
        title="Natural therapies"
        description="What each therapy is, what the research does and doesn’t show, and how to stay safe."
      />
      <Suspense fallback={<PageSkeleton />}>
        <Therapies searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Therapies({ searchParams }: Pick<PageProps<"/explore/therapies">, "searchParams">) {
  const params = await searchParams;
  const level = isOneOf(evidenceLevels, params.evidence) ? params.evidence : null;
  const { user } = await requireMember();
  const supabase = await createSupabaseServerClient();
  const [all, saved] = await Promise.all([listTherapies(supabase), savedIds(supabase, user.id, "therapy")]);
  const therapies = level ? all.filter((t) => t.evidence_level === level) : all;

  return (
    <div className="space-y-6">
      <p className="rounded-(--radius) bg-muted p-4 text-sm text-muted-foreground">
        Natural therapies can sit alongside medical care but shouldn’t replace it. Some, especially herbal remedies,
        interact with medicines. Talk to your GP or pharmacist first.
      </p>
      <nav aria-label="Filter by evidence" className="flex flex-wrap gap-2">
        {[null, ...evidenceLevels].map((l) => (
          <Link
            key={l ?? "all"}
            href={l ? `${routes.therapies}?evidence=${l}` : routes.therapies}
            aria-current={level === l ? "page" : undefined}
            className={cn(
              "rounded-full border border-border px-3.5 py-1.5 text-sm font-semibold transition-colors hover:border-primary/50",
              level === l && "border-primary bg-accent text-accent-foreground",
            )}
          >
            {l ? evidenceInfo[l].label : "All"}
          </Link>
        ))}
      </nav>
      {level ? <p className="text-sm text-muted-foreground">{evidenceInfo[level].description}</p> : null}

      {therapies.length === 0 ? (
        <EmptyState
          icon={Leaf}
          title={all.length === 0 ? "Therapy guides are being prepared" : "None at this level yet"}
          description={
            all.length === 0
              ? "Each guide is reviewed and referenced, with clear safety information, before it appears here."
              : "Try another evidence level."
          }
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {therapies.map((t) => (
            <li key={t.id} className="flex flex-col gap-3 rounded-(--radius) border border-border bg-card p-5">
              <div className="flex items-start justify-between gap-2">
                <Link href={therapyPath(t.slug)} className="font-heading text-xl hover:underline">
                  {t.name}
                </Link>
                <SaveButton contentType="therapy" contentId={t.id} title={t.name} saved={saved.has(t.id)} />
              </div>
              <p className="text-sm text-muted-foreground">{t.summary}</p>
              <EvidenceBadge level={t.evidence_level} className="mt-auto self-start" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
