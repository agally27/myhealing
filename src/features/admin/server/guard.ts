import "server-only";
import { notFound } from "next/navigation";
import { hasRole, requireMember, type Member } from "@/server/auth/session";

export type Staff = Member & { isAdmin: boolean };

/**
 * For admin pages: editors and admins only. Everyone else gets a plain 404,
 * so the portal's existence isn't advertised. Row Level Security still
 * decides what each query can touch.
 */
export async function requireEditorPage(): Promise<Staff> {
  const member = await requireMember();
  if (!(await hasRole("editor"))) notFound();
  return { ...member, isAdmin: await hasRole("admin") };
}

export async function requireAdminPage(): Promise<Staff> {
  const staff = await requireEditorPage();
  if (!staff.isAdmin) notFound();
  return staff;
}

/** For Server Actions: returns null instead of redirecting. */
export async function staffForAction(role: "editor" | "admin"): Promise<Staff | null> {
  const member = await requireMember();
  if (!(await hasRole(role))) return null;
  return { ...member, isAdmin: role === "admin" || (await hasRole("admin")) };
}
