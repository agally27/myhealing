import { ShoppingBasket } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Button } from "@/components/ui/button";
import { NewShoppingListButton } from "@/features/nutrition/components/new-list-button";
import { listShoppingLists } from "@/features/nutrition/server/service";
import { routes, shoppingListPath } from "@/lib/routes";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Shopping lists" };

export default function ShoppingListsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Nutrition"
        title="Shopping lists"
        description="Made from your meal plan, grouped by aisle. Add anything else you need."
        actions={<NewShoppingListButton />}
      />
      <Suspense fallback={<PageSkeleton />}>
        <Lists />
      </Suspense>
    </div>
  );
}

async function Lists() {
  const { user } = await requireMember();
  const supabase = await createSupabaseServerClient();
  const lists = await listShoppingLists(supabase, user.id);
  if (lists.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBasket}
        title="No shopping lists yet"
        description="Plan some meals, then choose “Make a shopping list”. Or start a blank list."
        action={
          <Button asChild variant="secondary">
            <Link href={routes.mealPlanner}>Go to the meal planner</Link>
          </Button>
        }
      />
    );
  }
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {lists.map((list) => (
        <li key={list.id}>
          <Link
            href={shoppingListPath(list.id)}
            className="flex items-center gap-4 rounded-(--radius) border border-border bg-card p-4 transition-colors hover:bg-muted"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <ShoppingBasket className="size-5" aria-hidden="true" />
            </span>
            <span className="space-y-0.5">
              <span className="block font-semibold">{list.title}</span>
              <span className="block text-sm text-muted-foreground">
                {list.total === 0
                  ? "Empty"
                  : list.remaining === 0
                    ? `All ${list.total} items ticked`
                    : `${list.remaining} of ${list.total} items to get`}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
