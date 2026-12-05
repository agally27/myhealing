import { Suspense } from "react";
import { SectionNav } from "@/components/shared/section-nav";
import { adminOnlyNav, editorNav } from "@/features/admin/nav";
import { getSessionUser, hasRole } from "@/server/auth/session";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="space-y-8">
      <Suspense fallback={null}>
        <AdminNav />
      </Suspense>
      {children}
    </div>
  );
}

/** Only staff see the admin navigation; each page also checks the role itself. */
async function AdminNav() {
  if (!(await getSessionUser()) || !(await hasRole("editor"))) return null;
  const items = (await hasRole("admin")) ? [...editorNav, ...adminOnlyNav] : [...editorNav];
  return <SectionNav items={items} label="Admin sections" />;
}
