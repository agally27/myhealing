"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { fail, type ActionResult } from "@/lib/action-result";
import { publicEnv } from "@/lib/env";
import { routes, safeNextPath } from "@/lib/routes";
import { createSupabaseServerClient } from "@/server/db/server";
import { friendlyAuthError } from "./errors";
import { emailOnlySchema, resetPasswordSchema, signInSchema, signUpSchema } from "./schemas";

function callbackUrl(next: string) {
  return `${publicEnv.NEXT_PUBLIC_SITE_URL}${routes.authCallback}?next=${encodeURIComponent(next)}`;
}

export async function signInAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = signInSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please check the highlighted fields.", z.flattenError(parsed.error).fieldErrors);

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error) return fail(friendlyAuthError(error.code));

  redirect(safeNextPath(parsed.data.next));
}

export async function signUpAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = signUpSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please check the highlighted fields.", z.flattenError(parsed.error).fieldErrors);

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { display_name: parsed.data.displayName },
      emailRedirectTo: callbackUrl(routes.onboarding),
    },
  });
  if (error) return fail(friendlyAuthError(error.code));

  // Email confirmation enabled → no session yet.
  if (!data.session) {
    return { ok: true, message: "Check your inbox — we've sent a link to confirm your email address." };
  }
  redirect(routes.onboarding);
}

export async function magicLinkAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = emailOnlySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please check the highlighted fields.", z.flattenError(parsed.error).fieldErrors);

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: { shouldCreateUser: false, emailRedirectTo: callbackUrl(safeNextPath(parsed.data.next)) },
  });
  // Don't reveal whether an account exists; only surface rate limiting.
  if (error?.code?.startsWith("over_")) return fail(friendlyAuthError(error.code));
  return { ok: true, message: "If there's an account for that email, a sign-in link is on its way." };
}

export async function forgotPasswordAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = emailOnlySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please check the highlighted fields.", z.flattenError(parsed.error).fieldErrors);

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: callbackUrl(routes.resetPassword),
  });
  if (error?.code?.startsWith("over_")) return fail(friendlyAuthError(error.code));
  return { ok: true, message: "If there's an account for that email, a reset link is on its way." };
}

export async function resetPasswordAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please check the highlighted fields.", z.flattenError(parsed.error).fieldErrors);

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "session_not_found" || error.status === 401) {
      return fail("Your reset link has expired. Please request a new one.");
    }
    return fail(friendlyAuthError(error.code));
  }
  redirect(routes.home);
}

export async function signOutAction() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect(routes.signIn);
}
