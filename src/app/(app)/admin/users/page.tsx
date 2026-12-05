import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { MemberControls } from "@/features/admin/components/member-controls";
import { requireAdminPage } from "@/features/admin/server/guard";
import { listMembers } from "@/features/admin/server/members";
import { createSupabaseServerClient } from "@/server/db/server";

export const metadata: Metadata = { title: "Members" };

export default function MembersPage({ searchParams }: PageProps<"/admin/users">) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Members"
        description="Account details and roles only. Members’ journals, moods, sleep and companion conversations are private and never shown here."
      />
      <Suspense fallback={<PageSkeleton />}>
        <Members searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const day = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "never";
const PAGE_SIZE = 25;

async function Members({ searchParams }: Pick<PageProps<"/admin/users">, "searchParams">) {
  const staff = await requireAdminPage();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const page = Math.max(0, Number(typeof params.page === "string" ? params.page : 0) || 0);
  const { members, total } = await listMembers(await createSupabaseServerClient(), q, page, PAGE_SIZE);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pageHref = (p: number) => `/admin/users?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) })}`;

  return (
    <div className="space-y-4">
      {params.deleted ? (
        <p role="status" className="rounded-xl bg-accent px-4 py-3 text-sm">
          The account and all its data were deleted.
        </p>
      ) : null}
      <form role="search" className="flex gap-2">
        <Input
          name="q"
          defaultValue={q}
          placeholder="Search by email or name"
          aria-label="Search members"
          className="h-10 max-w-sm rounded-full bg-card"
        />
      </form>
      <p className="text-sm text-muted-foreground">
        {total} {total === 1 ? "member" : "members"}
        {q ? ` matching “${q}”` : ""}
      </p>
      <ul className="space-y-3">
        {members.map((m) => (
          <li
            key={m.id}
            className="space-y-3 rounded-(--radius) border border-border bg-card p-4"
            aria-label={m.email ?? m.id}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold break-all">{m.email}</span>
              {m.display_name ? <span className="text-sm text-muted-foreground">({m.display_name})</span> : null}
              {m.roles.map((r) => (
                <Badge key={r} className="rounded-full">
                  {r === "admin" ? "Admin" : "Editor"}
                </Badge>
              ))}
              {m.id === staff.user.id ? (
                <Badge variant="secondary" className="rounded-full">
                  You
                </Badge>
              ) : null}
            </div>
            <p className="text-xs text-muted-foreground">
              Joined {day(m.created_at)} · last signed in {day(m.last_sign_in_at)}
              {m.onboarded ? "" : " · hasn’t finished onboarding"}
            </p>
            <MemberControls id={m.id} email={m.email ?? ""} roles={m.roles} isSelf={m.id === staff.user.id} />
          </li>
        ))}
      </ul>
      {pages > 1 ? (
        <nav aria-label="Pages" className="flex items-center gap-4 text-sm">
          {page > 0 ? (
            <Link href={pageHref(page - 1)} className="font-semibold text-primary">
              Previous
            </Link>
          ) : null}
          <span>
            Page {page + 1} of {pages}
          </span>
          {page + 1 < pages ? (
            <Link href={pageHref(page + 1)} className="font-semibold text-primary">
              Next
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
