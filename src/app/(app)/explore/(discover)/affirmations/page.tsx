import { Feather } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { getDailyAffirmation } from "@/features/affirmations/server/service";
import { AffirmationSaveButton } from "@/features/discovery/components/affirmation-save-button";
import { DeleteAffirmationButton } from "@/features/discovery/components/delete-affirmation-button";
import { OwnAffirmationForm } from "@/features/discovery/components/own-affirmation-form";
import { ShareCardDialog } from "@/features/discovery/components/share-card-dialog";
import {
  affirmationCategories,
  affirmationCategoryLabels,
  isOneOf,
  type AffirmationCategory,
} from "@/features/discovery/options";
import { listAffirmations, listUserAffirmations } from "@/features/discovery/server/service";
import { localDateKey } from "@/lib/dates";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Affirmations" };

export default function AffirmationsPage({ searchParams }: PageProps<"/explore/affirmations">) {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Discover"
        title="Affirmations"
        description="Words to return to. Keep the ones that speak to you, write your own, and turn any of them into a card."
      />
      <Suspense fallback={<PageSkeleton />}>
        <Affirmations searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Affirmations({ searchParams }: Pick<PageProps<"/explore/affirmations">, "searchParams">) {
  const params = await searchParams;
  const category: AffirmationCategory | null = isOneOf(affirmationCategories, params.category) ? params.category : null;
  const { user, profile } = await requireMember();
  const supabase = await createSupabaseServerClient();
  const [today, all, mine] = await Promise.all([
    getDailyAffirmation(supabase, localDateKey(new Date(), profile.timezone)),
    listAffirmations(supabase, category),
    listUserAffirmations(supabase, user.id),
  ]);
  const keptIds = new Set(mine.flatMap((m) => (m.affirmation_id ? [m.affirmation_id] : [])));
  type MyItem = { key: string; source: "own" | "editorial"; id: string; text: string; own: boolean };
  const myItems = mine.flatMap((m): MyItem[] =>
    m.body
      ? [{ key: m.id, source: "own", id: m.id, text: m.body, own: true }]
      : m.affirmation
        ? [{ key: m.id, source: "editorial", id: m.affirmation.id, text: m.affirmation.body, own: false }]
        : [],
  );

  return (
    <div className="space-y-10">
      {today ? (
        <section aria-labelledby="today-heading" className="space-y-3 rounded-(--radius) bg-surface-sand p-6">
          <h2 id="today-heading" className="text-sm font-semibold tracking-wide text-warm-foreground uppercase">
            Today’s affirmation
          </h2>
          <blockquote className="font-heading text-2xl leading-snug text-balance sm:text-3xl">{today.body}</blockquote>
          <div className="flex flex-wrap gap-1">
            <AffirmationSaveButton affirmationId={today.id} saved={keptIds.has(today.id)} />
            <ShareCardDialog source="editorial" id={today.id} text={today.body} />
          </div>
        </section>
      ) : null}

      <section aria-labelledby="mine-heading" className="space-y-4">
        <h2 id="mine-heading" className="font-heading text-2xl">
          My affirmations
        </h2>
        {myItems.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nothing here yet. Tap “Keep” on any affirmation below, or write your own.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {myItems.map((item) => (
              <li key={item.key} className="flex flex-col gap-3 rounded-(--radius) border border-border bg-card p-5">
                <p className="font-heading text-lg leading-snug">{item.text}</p>
                <div className="mt-auto flex items-center justify-between gap-2">
                  <span className="text-xs text-muted-foreground">{item.own ? "Written by you" : "Kept"}</span>
                  <div className="flex items-center gap-1">
                    <ShareCardDialog source={item.source} id={item.id} text={item.text} />
                    {item.own ? (
                      <DeleteAffirmationButton id={item.id} label={`Delete “${item.text}”`} />
                    ) : (
                      <AffirmationSaveButton affirmationId={item.id} saved />
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="max-w-xl">
          <OwnAffirmationForm />
        </div>
      </section>

      <section aria-labelledby="browse-heading" className="space-y-4">
        <h2 id="browse-heading" className="font-heading text-2xl">
          Browse
        </h2>
        <nav aria-label="Filter by theme" className="flex flex-wrap gap-2">
          {[null, ...affirmationCategories].map((c) => (
            <Link
              key={c ?? "all"}
              href={c ? `${routes.affirmations}?category=${c}` : routes.affirmations}
              aria-current={category === c ? "page" : undefined}
              scroll={false}
              className={cn(
                "rounded-full border border-border px-3.5 py-1.5 text-sm font-semibold transition-colors hover:border-primary/50",
                category === c && "border-primary bg-accent text-accent-foreground",
              )}
            >
              {c ? affirmationCategoryLabels[c] : "All"}
            </Link>
          ))}
        </nav>
        {all.length === 0 ? (
          <EmptyState
            icon={Feather}
            title={category ? "None in this theme yet" : "Affirmations are on their way"}
            description={
              category
                ? "Try another theme. You can always write your own above."
                : "Our editors are preparing a collection. You can write your own in the meantime."
            }
          />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {all.map((a) => (
              <li key={a.id} className="flex flex-col gap-3 rounded-(--radius) border border-border bg-card p-5">
                <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  {affirmationCategoryLabels[a.category] ?? a.category}
                </p>
                <p className="font-heading text-lg leading-snug">{a.body}</p>
                <div className="mt-auto flex flex-wrap gap-1">
                  <AffirmationSaveButton affirmationId={a.id} saved={keptIds.has(a.id)} />
                  <ShareCardDialog source="editorial" id={a.id} text={a.body} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
