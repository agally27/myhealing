import "server-only";
import type { SupabaseServerClient } from "@/server/db/server";

export type MemberRow = {
  id: string;
  email: string | null;
  display_name: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  onboarded: boolean;
  roles: ("admin" | "editor")[];
};

/**
 * The member directory. The database function checks the caller is an admin
 * and returns only account details, never journals, moods or other private data.
 */
export async function listMembers(supabase: SupabaseServerClient, search: string, page: number, pageSize = 25) {
  const { data, error } = await supabase.rpc("admin_list_members", {
    p_search: search,
    p_limit: pageSize,
    p_offset: page * pageSize,
  });
  if (error) throw error;
  const rows = data ?? [];
  return { members: rows as MemberRow[], total: rows.length ? Number(rows[0].total) : 0 };
}

export async function findMember(supabase: SupabaseServerClient, id: string) {
  const { data, error } = await supabase.rpc("admin_list_members", { p_search: id, p_limit: 5, p_offset: 0 });
  if (error) throw error;
  return ((data ?? []) as MemberRow[]).find((m) => m.id === id) ?? null;
}

export async function setRole(
  supabase: SupabaseServerClient,
  userId: string,
  role: "admin" | "editor",
  granted: boolean,
) {
  const { error } = await supabase.rpc("admin_set_role", { p_user: userId, p_role: role, p_granted: granted });
  return error;
}
