import { Bookmark } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Button } from "@/components/ui/button";
import { SaveButton } from "@/features/discovery/components/save-button";
import { listSavedDiscovery } from "@/features/discovery/server/service";
import { ActivityGrid } from "@/features/journey/components/activity-grid";
import { listSavedActivities } from "@/features/journey/server/service";
import { allergyConflicts } from "@/features/nutrition/allergy";
import { RecipeCard } from "@/features/nutrition/components/recipe-card";
import { listRecipes, nutritionProfile, savedRecipeIds } from "@/features/nutrition/server/service";
import { articlePath, podcastPath, routes, therapyPath } from "@/lib/routes";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Saved" };

export default function SavedPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Saved />
    </Suspense>
  );
}

async function Saved() {
  const { user } = await requireMember();
  const supabase = await createSupabaseServerClient();
  const [saved, recipeIds, recipes, member, discovery] = await Promise.all([
    listSavedActivities(supabase, user.id),
    savedRecipeIds(supabase, user.id),
    listRecipes(supabase),
    nutritionProfile(supabase, user.id),
    listSavedDiscovery(supabase, user.id),
  ]);
  const savedRecipes = recipes.filter((r) => recipeIds.has(r.id));
  const reading = [
    ...discovery.articles.map((a) => ({
      key: a.id,
      type: "article" as const,
      href: articlePath(a.slug),
      title: a.title,
      detail: a.summary,
      label: "Article",
    })),
    ...discovery.therapies.map((t) => ({
      key: t.id,
      type: "therapy" as const,
      href: therapyPath(t.slug),
      title: t.name,
      detail: t.summary,
      label: "Natural therapy",
    })),
    ...discovery.podcasts.map((p) => ({
      key: p.id,
      type: "podcast" as const,
      href: podcastPath(p.id),
      title: p.title,
      detail: p.publisher,
      label: "Podcast",
    })),
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Saved" description="Activities, recipes and reading you've kept for later." />
      {reading.length > 0 ? (
        <section aria-labelledby="saved-reading" className="space-y-3">
          <h2 id="saved-reading" className="font-heading text-xl">
            Reading & listening
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {reading.map((item) => (
              <li key={item.key} className="flex flex-col gap-2 rounded-(--radius) border border-border bg-card p-5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-semibold tracking-wide text-warm-foreground uppercase">{item.label}</p>
                  <SaveButton contentType={item.type} contentId={item.key} title={item.title} saved />
                </div>
                <Link href={item.href} className="font-semibold hover:underline">
                  {item.title}
                </Link>
                {item.detail ? <p className="line-clamp-2 text-sm text-muted-foreground">{item.detail}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {savedRecipes.length > 0 ? (
        <section aria-labelledby="saved-recipes" className="space-y-3">
          <h2 id="saved-recipes" className="font-heading text-xl">
            Recipes
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {savedRecipes.map((r) => (
              <RecipeCard key={r.id} recipe={r} saved conflicts={allergyConflicts(r, member.allergies)} />
            ))}
          </ul>
        </section>
      ) : null}
      {(savedRecipes.length > 0 || reading.length > 0) && saved.length > 0 ? (
        <h2 className="font-heading text-xl">Activities</h2>
      ) : null}
      {saved.length === 0 && (savedRecipes.length > 0 || reading.length > 0) ? null : saved.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="Nothing saved yet"
          description="Tap the bookmark on any activity to keep it here."
          action={
            <Button asChild variant="secondary">
              <Link href={routes.activities}>Browse activities</Link>
            </Button>
          }
        />
      ) : (
        <ActivityGrid activities={saved} savedIds={new Set(saved.map((a) => a.id))} />
      )}
    </div>
  );
}
