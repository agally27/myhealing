import { ShieldAlert, UserCheck } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { EvidencePanel } from "@/features/discovery/components/evidence-badge";
import { References } from "@/features/discovery/components/references";
import { ReviewNote } from "@/features/discovery/components/review-note";
import { RichText } from "@/features/discovery/components/rich-text";
import { SaveButton } from "@/features/discovery/components/save-button";
import { getTherapy, savedIds } from "@/features/discovery/server/service";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Natural therapy" };

export default function TherapyPage({ params }: PageProps<"/explore/therapies/[slug]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TherapyDetail params={params} />
    </Suspense>
  );
}

async function TherapyDetail({ params }: Pick<PageProps<"/explore/therapies/[slug]">, "params">) {
  const { slug } = await params;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) notFound();
  const { user } = await requireMember();
  const supabase = await createSupabaseServerClient();
  const [therapy, saved] = await Promise.all([getTherapy(supabase, slug), savedIds(supabase, user.id, "therapy")]);
  if (!therapy) notFound();

  return (
    <article className="max-w-2xl space-y-6">
      <PageHeader
        eyebrow="Natural therapy"
        title={therapy.name}
        description={therapy.summary}
        actions={
          <SaveButton
            contentType="therapy"
            contentId={therapy.id}
            title={therapy.name}
            saved={saved.has(therapy.id)}
            withLabel
          />
        }
      />
      <RichText text={therapy.overview} />
      <EvidencePanel level={therapy.evidence_level}>
        <RichText text={therapy.evidence_summary} />
      </EvidencePanel>
      <section
        aria-labelledby="safety-heading"
        className="space-y-3 rounded-(--radius) border-2 border-warm/60 bg-surface-sand p-5"
        data-testid="therapy-safety"
      >
        <h2 id="safety-heading" className="flex items-center gap-2 font-heading text-xl">
          <ShieldAlert className="size-5 text-warm-foreground" aria-hidden="true" /> Safety
        </h2>
        <RichText text={therapy.safety} />
      </section>
      {therapy.what_to_expect ? (
        <section aria-labelledby="expect-heading" className="space-y-3">
          <h2 id="expect-heading" className="font-heading text-xl">
            What to expect
          </h2>
          <RichText text={therapy.what_to_expect} />
        </section>
      ) : null}
      {therapy.practitioner_advice ? (
        <section aria-labelledby="practitioner-heading" className="space-y-3">
          <h2 id="practitioner-heading" className="flex items-center gap-2 font-heading text-xl">
            <UserCheck className="size-5 text-primary" aria-hidden="true" /> Finding a practitioner
          </h2>
          <RichText text={therapy.practitioner_advice} />
        </section>
      ) : null}
      <References references={therapy.references} />
      <ReviewNote reviewedBy={therapy.reviewed_by} reviewedAt={therapy.reviewed_at} />
    </article>
  );
}
