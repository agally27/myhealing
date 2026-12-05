"use server";

import { refresh } from "next/cache";
import { fail, type ActionResult } from "@/lib/action-result";
import { getMember, hasRole, requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";
import { IntegrationError } from "@/server/integrations/fetcher";
import type { PodcastShow } from "@/server/integrations/podcast-types";
import { latestEpisodes, lookupShow, searchPodcasts, type ProviderResult } from "@/server/integrations/podcasts";
import {
  addPodcastSchema,
  affirmationIdSchema,
  idSchema,
  ownAffirmationSchema,
  podcastSearchSchema,
  podcastStatusSchema,
  setSavedSchema,
} from "./schemas";
import {
  addOwnAffirmation,
  deleteUserAffirmation,
  isPublished,
  MAX_OWN_AFFIRMATIONS,
  saveAffirmation,
  setSaved,
  unsaveAffirmation,
} from "./server/service";

const sorry = "Something went wrong. Please try again.";

export async function setSavedAction(formData: FormData): Promise<ActionResult> {
  const parsed = setSavedSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("That item couldn’t be saved.");
  const { user } = await requireMember();
  const supabase = await createSupabaseServerClient();
  try {
    const { contentType, contentId, saved } = parsed.data;
    if (saved && !(await isPublished(supabase, contentType, contentId))) return fail("That item isn’t available.");
    await setSaved(supabase, user.id, contentType, contentId, saved);
  } catch (err) {
    console.error("[discovery] save failed", err);
    return fail(sorry);
  }
  refresh();
  return { ok: true, message: parsed.data.saved ? "Saved." : "Removed from saved." };
}

// ---------------------------------------------------------------------------
// Affirmations
// ---------------------------------------------------------------------------
export async function setAffirmationSavedAction(formData: FormData): Promise<ActionResult> {
  const parsed = affirmationIdSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("That affirmation couldn’t be saved.");
  const saved = formData.get("saved") === "true";
  const { user } = await requireMember();
  const supabase = await createSupabaseServerClient();
  try {
    if (saved) await saveAffirmation(supabase, user.id, parsed.data.affirmationId);
    else await unsaveAffirmation(supabase, user.id, parsed.data.affirmationId);
  } catch (err) {
    console.error("[discovery] affirmation save failed", err);
    return fail(sorry);
  }
  refresh();
  return { ok: true, message: saved ? "Added to your affirmations." : "Removed from your affirmations." };
}

export async function addOwnAffirmationAction(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = ownAffirmationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please check your affirmation.", parsed.error.flatten().fieldErrors);
  const { user } = await requireMember();
  const supabase = await createSupabaseServerClient();
  try {
    const added = await addOwnAffirmation(supabase, user.id, parsed.data.body);
    if (!added) return fail(`You can keep up to ${MAX_OWN_AFFIRMATIONS} of your own. Delete one to add another.`);
  } catch (err) {
    console.error("[discovery] own affirmation failed", err);
    return fail(sorry);
  }
  refresh();
  return { ok: true, message: "Added to your affirmations." };
}

export async function deleteUserAffirmationAction(formData: FormData): Promise<ActionResult> {
  const parsed = idSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("That affirmation couldn’t be removed.");
  const { user } = await requireMember();
  const supabase = await createSupabaseServerClient();
  try {
    await deleteUserAffirmation(supabase, user.id, parsed.data.id);
  } catch (err) {
    console.error("[discovery] delete affirmation failed", err);
    return fail(sorry);
  }
  refresh();
  return { ok: true, message: "Removed." };
}

// ---------------------------------------------------------------------------
// Podcasts (editors only; RLS enforces this too)
// ---------------------------------------------------------------------------
async function requireEditor() {
  const member = await getMember();
  if (!member || !(await hasRole("editor"))) return null;
  return member;
}

export type PodcastSearchResult = { apple: ProviderResult; spotify: ProviderResult; existing: string[] };

export async function searchPodcastsAction(
  _: ActionResult<PodcastSearchResult> | null,
  formData: FormData,
): Promise<ActionResult<PodcastSearchResult>> {
  if (!(await requireEditor())) return fail("Only editors can add podcasts.");
  const parsed = podcastSearchSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please check your search.", parsed.error.flatten().fieldErrors);
  const supabase = await createSupabaseServerClient();
  const [results, existing] = await Promise.all([
    searchPodcasts(parsed.data.term, fetch),
    supabase.from("podcasts").select("provider, external_id"),
  ]);
  return {
    ok: true,
    data: { ...results, existing: (existing.data ?? []).map((p) => `${p.provider}:${p.external_id}`) },
  };
}

export async function addPodcastAction(formData: FormData): Promise<ActionResult> {
  const editor = await requireEditor();
  if (!editor) return fail("Only editors can add podcasts.");
  const parsed = addPodcastSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("That podcast couldn’t be added.");
  let show: PodcastShow | null;
  try {
    show = await lookupShow(parsed.data.provider, parsed.data.externalId, fetch);
  } catch (err) {
    return fail(err instanceof IntegrationError ? err.message : "The podcast directory couldn’t be reached.");
  }
  if (!show) return fail("That podcast couldn’t be found.");
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("podcasts").insert({
    provider: show.provider,
    external_id: show.externalId,
    title: show.title,
    publisher: show.publisher,
    description: show.description,
    artwork_url: show.artworkUrl,
    external_url: show.externalUrl,
    editor_note: parsed.data.editorNote ?? null,
    added_by: editor.user.id,
  });
  if (error?.code === "23505") return fail("That podcast has already been added.");
  if (error) {
    console.error("[discovery] add podcast failed", error.message);
    return fail(sorry);
  }
  refresh();
  return { ok: true, message: `Added “${show.title}” as a draft.` };
}

export async function setPodcastStatusAction(formData: FormData): Promise<ActionResult> {
  if (!(await requireEditor())) return fail("Only editors can change podcasts.");
  const parsed = podcastStatusSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("That change couldn’t be made.");
  const supabase = await createSupabaseServerClient();
  const { id, status } = parsed.data;
  const { data: podcast, error } = await supabase
    .from("podcasts")
    .update({ status, published_at: status === "published" ? new Date().toISOString() : null })
    .eq("id", id)
    .select("id, title, provider, external_id")
    .single();
  if (error) {
    console.error("[discovery] podcast status failed", error.message);
    return fail(sorry);
  }
  let note = "";
  if (status === "published") {
    // Fetch episodes straight away rather than waiting for the nightly job.
    try {
      const now = new Date();
      const episodes = (
        await latestEpisodes(podcast as { provider: "apple" | "spotify"; external_id: string }, fetch, now)
      ).slice(0, 20);
      if (episodes.length) {
        const { error: epError } = await supabase.from("podcast_episodes").upsert(
          episodes.map((e) => ({
            podcast_id: id,
            external_id: e.externalId,
            title: e.title,
            summary: e.summary,
            published_at: e.publishedAt?.toISOString() ?? null,
            duration_seconds: e.durationSeconds,
            external_url: e.externalUrl,
          })),
          { onConflict: "podcast_id,external_id" },
        );
        if (epError) throw new Error(epError.message);
      }
      await supabase
        .from("podcasts")
        .update({ episodes_refreshed_at: now.toISOString(), refresh_error: null })
        .eq("id", id);
    } catch (err) {
      console.error("[discovery] episode fetch failed", err);
      note = " Episodes will be fetched by the nightly update.";
    }
  }
  refresh();
  const verb = status === "published" ? "Published" : status === "archived" ? "Archived" : "Moved to drafts";
  return { ok: true, message: `${verb} “${podcast.title}”.${note}` };
}

export async function deletePodcastAction(formData: FormData): Promise<ActionResult> {
  if (!(await requireEditor())) return fail("Only editors can remove podcasts.");
  const parsed = idSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("That podcast couldn’t be removed.");
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("podcasts").delete().eq("id", parsed.data.id);
  if (error) return fail(sorry);
  refresh();
  return { ok: true, message: "Removed." };
}
