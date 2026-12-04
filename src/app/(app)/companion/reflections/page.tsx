import { Lock, NotebookPen } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { SupportResources } from "@/components/shared/support-resources";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AiUnavailable } from "@/features/companion/components/ai-unavailable";
import { DeleteInsightButton, GenerateInsightButton } from "@/features/companion/components/insight-controls";
import { listInsights } from "@/features/companion/server/insights";
import { getAiPermissions } from "@/features/preferences/server/service";
import { formatDateKey } from "@/lib/dates";
import { routes } from "@/lib/routes";
import { aiStatus } from "@/server/ai/provider";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Journal reflections" };

export default function ReflectionsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="AI Companion"
        title="Journal reflections"
        description="Gentle observations about themes in your recent journal entries. Private entries are never included."
      />
      <Suspense fallback={<PageSkeleton />}>
        <Reflections />
      </Suspense>
    </div>
  );
}

async function Reflections() {
  const { user } = await requireMember();
  const supabase = await createSupabaseServerClient();
  const status = aiStatus();
  const [permissions, insights] = await Promise.all([
    getAiPermissions(supabase, user.id),
    listInsights(supabase, user.id),
  ]);

  if (!permissions.allow_journal) {
    return (
      <EmptyState
        icon={Lock}
        title="Your journal stays private"
        description="Reflections need your permission to read recent non-private journal entries. You can change this whenever you like."
        action={
          <Button asChild variant="outline">
            <Link href={routes.profilePrivacy}>Review Privacy & AI</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      {status.available ? (
        <div className="flex flex-wrap items-center gap-3">
          <GenerateInsightButton label={insights.length ? "Reflect again" : undefined} />
          <p className="text-sm text-muted-foreground">Uses up to 20 non-private entries from the last 14 days.</p>
        </div>
      ) : (
        <AiUnavailable feature="Journal reflections" />
      )}

      {insights.length === 0 ? (
        status.available ? (
          <EmptyState
            icon={NotebookPen}
            title="No reflections yet"
            description="When you're ready, ask for a reflection on your recent entries."
          />
        ) : null
      ) : (
        <ol className="space-y-5">
          {insights.map((insight) => (
            <li key={insight.id}>
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <CardTitle>
                        {formatDateKey(insight.period_start)} – {formatDateKey(insight.period_end)}
                      </CardTitle>
                      <CardDescription>
                        Based on {insight.entry_count} {insight.entry_count === 1 ? "entry" : "entries"}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      {insight.content.simulated ? <Badge variant="secondary">Test mode</Badge> : null}
                      <DeleteInsightButton insightId={insight.id} />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 text-sm leading-relaxed">
                  <p>{insight.content.summary}</p>
                  {insight.content.themes.length ? (
                    <div className="space-y-2">
                      <h3 className="font-semibold">Themes you might notice</h3>
                      <ul className="space-y-2">
                        {insight.content.themes.map((theme) => (
                          <li key={theme.title} className="rounded-xl bg-muted px-3 py-2">
                            <span className="font-semibold">{theme.title}</span>
                            <span className="block text-muted-foreground">{theme.observation}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {insight.content.suggestions.length ? (
                    <div className="space-y-2">
                      <h3 className="font-semibold">Small things to try</h3>
                      <ul className="list-disc space-y-1 pl-5">
                        {insight.content.suggestions.map((s) => (
                          <li key={s}>{s}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {insight.content.needsSupport ? (
                    <SupportResources intro="Some of what you wrote sounds heavy. Talking to someone can help." />
                  ) : null}
                  <p className="text-xs text-muted-foreground">
                    Reflections are observations, not a diagnosis. If something persists or worries you, speak to your
                    GP.
                  </p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
