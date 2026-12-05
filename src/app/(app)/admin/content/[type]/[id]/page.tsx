import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { ContentEditor } from "@/features/admin/components/content-editor";
import { contentType } from "@/features/admin/content-types";
import { requireEditorPage } from "@/features/admin/server/guard";
import { activityOptions, getChildren, getItem } from "@/features/admin/server/content";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Edit content" };

export default function EditContentPage({ params }: PageProps<"/admin/content/[type]/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EditContent params={params} />
    </Suspense>
  );
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function EditContent({ params }: Pick<PageProps<"/admin/content/[type]/[id]">, "params">) {
  const { type: key, id } = await params;
  const type = contentType(key);
  if (!type || !UUID.test(id)) notFound();
  await requireEditorPage();
  const supabase = await createSupabaseServerClient();
  const item = await getItem(supabase, type, id);
  if (!item) notFound();
  const [childRows, activities] = await Promise.all([
    getChildren(supabase, type, id),
    type.children === "days" ? activityOptions(supabase) : Promise.resolve([]),
  ]);
  return <ContentEditor type={type} item={item} childRows={childRows} activities={activities} />;
}
