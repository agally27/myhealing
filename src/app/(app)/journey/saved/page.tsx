import { Bookmark } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Button } from "@/components/ui/button";
import { ActivityGrid } from "@/features/journey/components/activity-grid";
import { listSavedActivities } from "@/features/journey/server/service";
import { allergyConflicts } from "@/features/nutrition/allergy";
import { RecipeCard } from "@/features/nutrition/components/recipe-card";
import { listRecipes, nutritionProfile, savedRecipeIds } from "@/features/nutrition/server/service";
import { routes } from "@/lib/routes";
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
  const [saved, recipeIds, recipes, member] = await Promise.all([
    listSavedActivities(supabase, user.id),
    savedRecipeIds(supabase, user.id),
    listRecipes(supabase),
    nutritionProfile(supabase, user.id),
  ]);
  const savedRecipes = recipes.filter((r) => recipeIds.has(r.id));
  return (
    <div className="space-y-6">
      <PageHeader title="Saved" description="Activities and recipes you've kept for later." />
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
      {savedRecipes.length > 0 && saved.length > 0 ? <h2 className="font-heading text-xl">Activities</h2> : null}
      {saved.length === 0 && savedRecipes.length > 0 ? null : saved.length === 0 ? (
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
