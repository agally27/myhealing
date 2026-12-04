import type { Metadata } from "next";
import { Suspense } from "react";
import { z } from "zod";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { CompanionWorkspace } from "@/features/companion/components/workspace";

export const metadata: Metadata = { title: "AI Companion" };

const searchSchema = z.object({ c: z.uuid().optional().catch(undefined) });

export default function CompanionPage({ searchParams }: PageProps<"/companion">) {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="AI Companion"
        title="Talk it through"
        description="A calm, supportive companion that only uses what you've chosen to share. Wellbeing support — never diagnosis or treatment."
      />
      <Suspense fallback={<PageSkeleton />}>
        <Workspace searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Workspace({ searchParams }: Pick<PageProps<"/companion">, "searchParams">) {
  const raw = await searchParams;
  const { c } = searchSchema.parse({ c: Array.isArray(raw.c) ? raw.c[0] : raw.c });
  return <CompanionWorkspace conversationId={c} />;
}
