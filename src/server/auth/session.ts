import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { routes } from "@/lib/routes";
import { createSupabaseServerClient } from "@/server/db/server";
import type { Tables } from "@/types/database";

export type SessionUser = { id: string; email: string | null };

/**
 * Data Access Layer entry point: verifies the session (JWT signature/expiry via
 * getClaims) once per request. Returns null when signed out.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;
  return { id: claims.sub, email: typeof claims.email === "string" ? claims.email : null };
});

/** Use in Server Components, Server Actions and Route Handlers that need a user. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(routes.signIn);
  return user;
}

export type Member = { user: SessionUser; profile: Tables<"profiles"> };

/** The signed-in user's profile, cached per request. */
export const getMember = cache(async (): Promise<Member | null> => {
  const user = await getSessionUser();
  if (!user) return null;
  const supabase = await createSupabaseServerClient();
  const { data: profile, error } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (error || !profile) return null;
  return { user, profile };
});

/** Requires a signed-in member who has finished (or skipped) onboarding. */
export async function requireMember(): Promise<Member> {
  const member = await getMember();
  if (!member) redirect(routes.signIn);
  if (!member.profile.onboarding_completed_at) redirect(routes.onboarding);
  return member;
}

/** Whether the current user holds a role (admin implies editor). */
export async function hasRole(role: "admin" | "editor") {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("has_role", { required: role });
  return !error && data === true;
}
