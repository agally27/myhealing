"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { type ActionResult, fail } from "@/lib/action-result";
import { localDateKey } from "@/lib/dates";
import { programmePath, routes } from "@/lib/routes";
import { AiError, aiError } from "@/server/ai/errors";
import { formatLibrary, loadLibrary } from "@/server/ai/library";
import { PROGRAMME_SYSTEM } from "@/server/ai/prompts";
import { runStructured } from "@/server/ai/run";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";
import { generatedProgrammeSchema, normaliseProgramme, programmeRequestSchema, simulatedProgramme } from "./programmes";
import { loadConsentedContext, renderContext } from "./server/context";
import { archiveProgramme, createProgramme, deleteProgramme, startProgramme } from "./server/programmes";

export async function createProgrammeAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = programmeRequestSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please check the form.", z.flattenError(parsed.error).fieldErrors);
  const { focus, durationDays } = parsed.data;
  const { user, profile } = await requireMember();
  const today = localDateKey(new Date(), profile.timezone);
  let programmeId: string;
  try {
    const supabase = await createSupabaseServerClient();
    const library = await loadLibrary(supabase);
    if (!library.length) return fail("The activity library is still being prepared. Please check back soon.");
    const { data } = await loadConsentedContext(supabase, user.id, { today, displayName: profile.display_name });
    const context = renderContext(data);
    const slugs = new Set(library.map((a) => a.slug));

    const raw = await runStructured(supabase, "programme", context.shared, {
      system: { stable: PROGRAMME_SYSTEM, library: formatLibrary(library), context: context.text || undefined },
      prompt: `Create a ${durationDays}-day programme focused on: ${focus}`,
      schema: generatedProgrammeSchema,
      maxTokens: 16000,
      effort: "medium",
      simulate: () => simulatedProgramme(durationDays, focus, [...slugs]),
    });
    const draft = normaliseProgramme(raw, durationDays, slugs);
    if (!draft) throw aiError("invalid_output");
    programmeId = await createProgramme(supabase, user.id, draft, {
      focus,
      durationDays,
      activityIds: new Map(library.map((a) => [a.slug, a.id])),
    });
  } catch (err) {
    if (err instanceof AiError) return fail(err.message);
    console.error("[programmes] create failed", err);
    return fail("We couldn't create that programme. Please try again.");
  }
  revalidatePath(routes.companionProgrammes);
  redirect(programmePath(programmeId));
}

const idSchema = z.object({ programmeId: z.uuid() });

async function withProgramme(
  formData: FormData,
  run: (ctx: {
    supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>;
    userId: string;
    id: string;
    today: string;
  }) => Promise<void>,
  failure: string,
): Promise<ActionResult> {
  const parsed = idSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid request.");
  const { user, profile } = await requireMember();
  try {
    const supabase = await createSupabaseServerClient();
    await run({
      supabase,
      userId: user.id,
      id: parsed.data.programmeId,
      today: localDateKey(new Date(), profile.timezone),
    });
  } catch (err) {
    console.error("[programmes] action failed", err);
    return fail(failure);
  }
  revalidatePath(routes.companionProgrammes, "layout");
  revalidatePath(routes.journey, "layout");
  return { ok: true };
}

export async function startProgrammeAction(formData: FormData): Promise<ActionResult> {
  const result = await withProgramme(
    formData,
    async ({ supabase, userId, id, today }) => {
      await startProgramme(supabase, userId, id, today);
    },
    "We couldn't start that programme. Please try again.",
  );
  return result.ok ? { ok: true, message: "Programme started. Today's activity is on your journey." } : result;
}

export async function archiveProgrammeAction(formData: FormData): Promise<ActionResult> {
  const result = await withProgramme(
    formData,
    ({ supabase, userId, id }) => archiveProgramme(supabase, userId, id),
    "We couldn't archive that programme. Please try again.",
  );
  if (!result.ok) return result;
  redirect(routes.companionProgrammes);
}

export async function deleteProgrammeAction(formData: FormData): Promise<ActionResult> {
  const result = await withProgramme(
    formData,
    ({ supabase, userId, id }) => deleteProgramme(supabase, userId, id),
    "We couldn't delete that programme. Please try again.",
  );
  if (!result.ok) return result;
  redirect(routes.companionProgrammes);
}
