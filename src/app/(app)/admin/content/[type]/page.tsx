import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { contentType, statusLabels, type ContentStatus } from "@/features/admin/content-types";
import { contentEditPath, contentListPath, contentNewPath } from "@/features/admin/nav";
import { requireEditorPage } from "@/features/admin/server/guard";
import { listItems } from "@/features/admin/server/content";
import { createSupabaseServerClient } from "@/server/db/server";
import { FileText } from "lucide-react";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Admin content" };

export default function ContentListPage({ params, searchParams }: PageProps<"/admin/content/[type]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ContentList params={params} searchParams={searchParams} />
    </Suspense>
  );
}

const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

async function ContentList({ params, searchParams }: PageProps<"/admin/content/[type]">) {
  const [{ type: key }, query] = await Promise.all([params, searchParams]);
  const type = contentType(key);
  if (!type) notFound();
  await requireEditorPage();
  const status =
    typeof query.status === "string" && query.status in statusLabels ? (query.status as ContentStatus) : undefined;
  const q = typeof query.q === "string" ? query.q.trim().slice(0, 100) : "";
  const items = await listItems(await createSupabaseServerClient(), type, { status, q });
  const tabs: { label: string; status?: ContentStatus }[] = [
    { label: "All" },
    ...(type.statusful
      ? (Object.keys(statusLabels) as ContentStatus[]).map((s) => ({ label: statusLabels[s], status: s }))
      : []),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={type.label}
        actions={
          <Link href={contentNewPath(type.key)} className={buttonVariants()}>
            New {type.singular}
          </Link>
        }
      />
      <div className="flex flex-wrap items-center gap-3">
        {tabs.length > 1 ? (
          <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
            {tabs.map((t) => {
              const active = t.status === status;
              const href = t.status ? `${contentListPath(type.key)}?status=${t.status}` : contentListPath(type.key);
              return (
                <Link
                  key={t.label}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-sm font-semibold",
                    active ? "border-primary bg-accent text-accent-foreground" : "border-border bg-card",
                  )}
                >
                  {t.label}
                </Link>
              );
            })}
          </nav>
        ) : null}
        <form role="search" className="ml-auto flex gap-2">
          {status ? <input type="hidden" name="status" value={status} /> : null}
          <Input
            name="q"
            defaultValue={q}
            placeholder="Search titles"
            aria-label={`Search ${type.label.toLowerCase()}`}
            className="h-9 w-48 rounded-full bg-card"
          />
        </form>
      </div>
      {items.length === 0 ? (
        <EmptyState icon={FileText} title={q || status ? "Nothing matches" : `No ${type.label.toLowerCase()} yet`} />
      ) : (
        <ul className="divide-y divide-border rounded-(--radius) border border-border bg-card">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={contentEditPath(type.key, item.id)}
                className="flex flex-wrap items-center gap-3 px-4 py-3 hover:bg-muted"
              >
                <span className="min-w-0 flex-1 truncate font-semibold">{item.title || "(untitled)"}</span>
                {item.extra ? <span className="text-xs text-destructive">{item.extra}</span> : null}
                {item.status ? (
                  <Badge variant={item.status === "published" ? "default" : "secondary"} className="rounded-full">
                    {statusLabels[item.status]}
                  </Badge>
                ) : (
                  <Badge variant={item.enabled ? "default" : "secondary"} className="rounded-full">
                    {item.enabled ? "Enabled" : "Not enabled"}
                  </Badge>
                )}
                <span className="text-xs text-muted-foreground">Updated {day(item.updated_at)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
