import { CalendarRange } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AiUnavailable } from "@/features/companion/components/ai-unavailable";
import { ProgrammeForm } from "@/features/companion/components/programme-form";
import { listProgrammes } from "@/features/companion/server/programmes";
import { programmePath } from "@/lib/routes";
import { aiStatus } from "@/server/ai/provider";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Programmes" };

const statusLabel: Record<string, string> = { draft: "Not started", active: "In progress", completed: "Completed" };

export default function ProgrammesPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="AI Companion"
        title="Programmes"
        description="Gentle 7, 14 or 30-day plans built around what you'd like to focus on, using activities from the myhealing library."
      />
      <Suspense fallback={<PageSkeleton />}>
        <Programmes />
      </Suspense>
    </div>
  );
}

async function Programmes() {
  const { user } = await requireMember();
  const supabase = await createSupabaseServerClient();
  const status = aiStatus();
  const programmes = await listProgrammes(supabase, user.id);

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <section aria-labelledby="new-programme" className="lg:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle id="new-programme">Create a programme</CardTitle>
            <CardDescription>Uses only the information you’ve chosen to share with your companion.</CardDescription>
          </CardHeader>
          <CardContent>
            {status.available ? <ProgrammeForm /> : <AiUnavailable feature="Programme creation" />}
          </CardContent>
        </Card>
      </section>
      <section aria-labelledby="your-programmes" className="space-y-3 lg:col-span-3">
        <h2 id="your-programmes" className="font-semibold">
          Your programmes
        </h2>
        {programmes.length === 0 ? (
          <EmptyState
            icon={CalendarRange}
            title="No programmes yet"
            description="Programmes you create will appear here."
          />
        ) : (
          <ul className="space-y-3">
            {programmes.map((p) => (
              <li key={p.id}>
                <Link
                  href={programmePath(p.id)}
                  className="block rounded-(--radius) border border-border p-4 transition-colors hover:bg-muted"
                >
                  <span className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">{p.title}</span>
                    <Badge variant={p.status === "active" ? "default" : "secondary"}>
                      {statusLabel[p.status] ?? p.status}
                    </Badge>
                  </span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    {p.duration_days} days · {p.summary}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
