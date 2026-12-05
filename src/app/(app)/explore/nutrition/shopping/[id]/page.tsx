import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { ShoppingListView } from "@/features/nutrition/components/shopping-list";
import { getShoppingList } from "@/features/nutrition/server/service";
import { routes } from "@/lib/routes";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Shopping list" };

export default function ShoppingListPage({ params }: PageProps<"/explore/nutrition/shopping/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ShoppingList params={params} />
    </Suspense>
  );
}

async function ShoppingList({ params }: Pick<PageProps<"/explore/nutrition/shopping/[id]">, "params">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { user } = await requireMember();
  const supabase = await createSupabaseServerClient();
  const list = await getShoppingList(supabase, user.id, id);
  if (!list) notFound();
  return (
    <div className="space-y-6">
      <Link
        href={routes.shoppingLists}
        className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> All lists
      </Link>
      <PageHeader title={list.title} />
      <ShoppingListView listId={list.id} items={list.items} />
    </div>
  );
}
