import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { ContentEditor } from "@/features/admin/components/content-editor";
import { contentType } from "@/features/admin/content-types";
import { requireEditorPage } from "@/features/admin/server/guard";

export const metadata: Metadata = { title: "New content" };

export default function NewContentPage({ params }: PageProps<"/admin/content/[type]/new">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewContent params={params} />
    </Suspense>
  );
}

async function NewContent({ params }: Pick<PageProps<"/admin/content/[type]/new">, "params">) {
  const type = contentType((await params).type);
  if (!type) notFound();
  await requireEditorPage();
  return <ContentEditor type={type} item={null} />;
}
