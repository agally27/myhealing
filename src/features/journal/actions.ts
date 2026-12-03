"use server";

import { redirect } from "next/navigation";
import { refresh, revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, type ActionResult } from "@/lib/action-result";
import { addDays, localDateKey } from "@/lib/dates";
import { journalEntryPath, routes } from "@/lib/routes";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";
import { MAX_PHOTO_BYTES, MAX_PHOTOS_PER_ENTRY } from "./entry-types";
import { extensionFor, sniffImageType } from "./images";
import { entrySchema } from "./schemas";
import {
  addMedia,
  createEntry,
  deleteEntry,
  listMedia,
  removeMedia,
  setFavourite,
  updateEntry,
} from "./server/service";

const entryIdSchema = z.object({ entryId: z.uuid() });

/** Entries may be dated up to a year back, never in the future (member's local day). */
function dateError(entryDate: string, today: string) {
  if (entryDate > today) return "Entries can't be dated in the future.";
  if (entryDate < addDays(today, -366)) return "Entries can be dated up to a year back.";
  return null;
}

export async function saveEntryAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = entrySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please check your entry.", z.flattenError(parsed.error).fieldErrors);
  const entryId = formData.get("entryId");
  const { user, profile } = await requireMember();
  const today = localDateKey(new Date(), profile.timezone);
  const badDate = dateError(parsed.data.entryDate, today);
  if (badDate) return fail(badDate, { entryDate: [badDate] });

  let id: string;
  try {
    const supabase = await createSupabaseServerClient();
    if (typeof entryId === "string" && entryId) {
      const idCheck = entryIdSchema.safeParse({ entryId });
      if (!idCheck.success) return fail("Invalid request.");
      const found = await updateEntry(supabase, user.id, entryId, parsed.data);
      if (!found) return fail("That entry could not be found.");
      id = entryId;
    } else {
      id = await createEntry(supabase, user.id, parsed.data);
    }
  } catch (err) {
    console.error("[journal] save failed", err);
    return fail("We couldn't save your entry. Your words are still here — please try again.");
  }
  revalidatePath(routes.journal, "layout");
  redirect(`${journalEntryPath(id)}?saved=1`);
}

export async function toggleFavouriteAction(formData: FormData): Promise<ActionResult> {
  const parsed = entryIdSchema.extend({ value: z.enum(["true", "false"]) }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid request.");
  const { user } = await requireMember();
  try {
    const supabase = await createSupabaseServerClient();
    await setFavourite(supabase, user.id, parsed.data.entryId, parsed.data.value === "true");
  } catch (err) {
    console.error("[journal] favourite failed", err);
    return fail("Something went wrong. Please try again.");
  }
  refresh();
  return { ok: true };
}

export async function deleteEntryAction(formData: FormData): Promise<ActionResult> {
  const parsed = entryIdSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid request.");
  const { user } = await requireMember();
  try {
    const supabase = await createSupabaseServerClient();
    await deleteEntry(supabase, user.id, parsed.data.entryId);
  } catch (err) {
    console.error("[journal] delete failed", err);
    return fail("We couldn't delete that entry. Please try again.");
  }
  revalidatePath(routes.journal, "layout");
  redirect(`${routes.journal}?deleted=1`);
}

export async function uploadPhotoAction(formData: FormData): Promise<ActionResult> {
  const parsed = entryIdSchema.safeParse({ entryId: formData.get("entryId") });
  const file = formData.get("photo");
  if (!parsed.success || !(file instanceof File)) return fail("Please choose a photo.");
  if (file.size === 0 || file.size > MAX_PHOTO_BYTES) return fail("That photo is too large. Please try a smaller one.");

  const bytes = new Uint8Array(await file.arrayBuffer());
  const mimeType = sniffImageType(bytes);
  if (!mimeType) return fail("Please choose a JPEG, PNG or WebP image.");

  const { user } = await requireMember();
  try {
    const supabase = await createSupabaseServerClient();
    const existing = await listMedia(supabase, user.id, parsed.data.entryId);
    if (existing.length >= MAX_PHOTOS_PER_ENTRY) return fail(`Entries can hold up to ${MAX_PHOTOS_PER_ENTRY} photos.`);
    await addMedia(supabase, user.id, parsed.data.entryId, { bytes, mimeType, extension: extensionFor[mimeType] });
  } catch (err) {
    console.error("[journal] upload failed", err);
    return fail("We couldn't add that photo. Please try again.");
  }
  refresh();
  return { ok: true, message: "Photo added." };
}

export async function removePhotoAction(formData: FormData): Promise<ActionResult> {
  const parsed = z.object({ mediaId: z.uuid() }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid request.");
  const { user } = await requireMember();
  try {
    const supabase = await createSupabaseServerClient();
    await removeMedia(supabase, user.id, parsed.data.mediaId);
  } catch (err) {
    console.error("[journal] remove photo failed", err);
    return fail("We couldn't remove that photo. Please try again.");
  }
  refresh();
  return { ok: true, message: "Photo removed." };
}
