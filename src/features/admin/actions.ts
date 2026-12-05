"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fail, type ActionResult } from "@/lib/action-result";
import { deleteAccountCompletely } from "@/server/account-deletion";
import { writeAuditLog } from "@/server/audit";
import { createSupabaseServerClient } from "@/server/db/server";
import { contentType, type ContentStatus } from "./content-types";
import { staffForAction } from "./server/guard";
import { deleteItem, getItem, insertItem, replaceChildren, setStatus, updateItem } from "./server/content";
import { findMember, setRole } from "./server/members";
import { childSchemas, describeDbError, numberRows, readFields } from "./validation";

const notAllowed = () => fail("You don’t have permission to do that.");
const editPath = (key: string, id: string) => `/admin/content/${key}/${id}`;

function dbProblem(error: { code?: string; message: string; details?: string | null }, what: string) {
  const friendly = describeDbError(error);
  if (!friendly) console.error(`[admin] ${what} failed`, error);
  return fail(friendly ?? "Something went wrong. Please try again.");
}

// ---------------------------------------------------------------------------
// Content
// ---------------------------------------------------------------------------
const audioFileSchema = z.object({
  storage_path: z.string().regex(/^[a-z0-9-]+\/[A-Za-z0-9._-]+$/, "Upload a file first"),
  mime_type: z.enum(
    ["audio/mpeg", "audio/mp4", "audio/aac", "audio/ogg", "audio/webm", "audio/wav"],
    "Upload a file first",
  ),
  duration_seconds: z.coerce.number().int().min(1, "Upload a file first").max(21600),
});

export async function saveContentAction(
  typeKey: string,
  id: string | null,
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const type = contentType(typeKey);
  if (!type) return fail("Unknown content type.");
  const staff = await staffForAction("editor");
  if (!staff) return notAllowed();

  const parsed = readFields(type, formData);
  if (!parsed.success) return fail("Please check the highlighted fields.", z.flattenError(parsed.error).fieldErrors);
  const values: Record<string, unknown> = { ...parsed.data };

  if (type.audioUpload) {
    const file = audioFileSchema.safeParse(Object.fromEntries(formData));
    if (!file.success) return fail("Upload an audio file first.", z.flattenError(file.error).fieldErrors);
    Object.assign(values, file.data);
  }
  if (typeof formData.get("review_note") === "string") {
    values.review_note = String(formData.get("review_note")).trim().slice(0, 1000) || null;
  }

  const supabase = await createSupabaseServerClient();
  if (id) {
    const { found, error } = await updateItem(supabase, type, id, values);
    if (error) return dbProblem(error, "update");
    if (!found) return fail("That item no longer exists.");
    await writeAuditLog({ actorId: staff.user.id, action: "admin.content_updated", entity: type.table, entityId: id });
    refresh();
    return { ok: true, message: "Saved." };
  }
  const { id: newId, error } = await insertItem(supabase, type, values, staff.user.id);
  if (error || !newId) return dbProblem(error ?? { message: "no id" }, "insert");
  await writeAuditLog({ actorId: staff.user.id, action: "admin.content_created", entity: type.table, entityId: newId });
  redirect(editPath(type.key, newId));
}

export async function saveChildrenAction(
  typeKey: string,
  id: string,
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const type = contentType(typeKey);
  if (!type?.children) return fail("Unknown content type.");
  const staff = await staffForAction("editor");
  if (!staff) return notAllowed();
  let json: unknown;
  try {
    json = JSON.parse(String(formData.get("rows") ?? "[]"));
  } catch {
    return fail("Invalid request.");
  }
  const parsed = childSchemas[type.children].safeParse(json);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the rows.");
  const error = await replaceChildren(
    await createSupabaseServerClient(),
    type,
    type.children,
    id,
    numberRows(type.children, parsed.data as Record<string, unknown>[]),
  );
  if (error) return dbProblem(error, "save children");
  await writeAuditLog({
    actorId: staff.user.id,
    action: "admin.content_updated",
    entity: type.table,
    entityId: id,
    metadata: { part: type.children },
  });
  refresh();
  return { ok: true, message: "Saved." };
}

const statusSchema = z.object({ id: z.uuid(), status: z.enum(["draft", "published", "archived"]) });

export async function setStatusAction(typeKey: string, formData: FormData): Promise<ActionResult> {
  const type = contentType(typeKey);
  if (!type?.statusful) return fail("Unknown content type.");
  const parsed = statusSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid request.");
  const staff = await staffForAction("editor");
  if (!staff) return notAllowed();
  const supabase = await createSupabaseServerClient();
  const item = await getItem(supabase, type, parsed.data.id);
  if (!item) return fail("That item no longer exists.");
  const status = parsed.data.status as ContentStatus;
  const { error } = await setStatus(supabase, type, parsed.data.id, status, {
    published_at: (item.published_at as string | null) ?? null,
  });
  if (error) return dbProblem(error, "status");
  await writeAuditLog({
    actorId: staff.user.id,
    action: `admin.content_${status}`,
    entity: type.table,
    entityId: parsed.data.id,
  });
  refresh();
  const messages = {
    published: "Published. Members can see it now.",
    draft: "Moved back to draft.",
    archived: "Archived. Members no longer see it.",
  };
  return { ok: true, message: messages[status] };
}

/**
 * Delete is only for things members have never seen. Anything that has been
 * published is archived instead, so members' history (journey items, saved
 * items, meal plans, challenge progress) is never pulled out from under them.
 */
export async function deleteContentAction(typeKey: string, formData: FormData): Promise<ActionResult> {
  const type = contentType(typeKey);
  if (!type) return fail("Unknown content type.");
  const parsed = z.object({ id: z.uuid() }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid request.");
  const staff = await staffForAction("editor");
  if (!staff) return notAllowed();
  const supabase = await createSupabaseServerClient();
  const item = await getItem(supabase, type, parsed.data.id);
  if (!item) return fail("That item no longer exists.");
  if (type.statusful && item.published_at) {
    return fail("This has been published before, so archive it instead of deleting it.");
  }
  if (type.audioUpload && typeof item.storage_path === "string") {
    await supabase.storage.from("studio-audio").remove([item.storage_path]);
  }
  const { error } = await deleteItem(supabase, type, parsed.data.id);
  if (error) return dbProblem(error, "delete");
  await writeAuditLog({
    actorId: staff.user.id,
    action: "admin.content_deleted",
    entity: type.table,
    entityId: parsed.data.id,
  });
  redirect(`/admin/content/${type.key}`);
}

// ---------------------------------------------------------------------------
// Audio upload: the browser uploads straight to private storage with a
// one-time signed URL (files are too large to pass through a Server Action).
// ---------------------------------------------------------------------------
const audioExtensions: Record<string, string> = {
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/aac": "aac",
  "audio/ogg": "ogg",
  "audio/webm": "webm",
  "audio/wav": "wav",
};
const uploadSchema = z.object({
  studio: z.enum(["meditation", "sleep", "sound", "breathing"], "Choose the studio first"),
  mimeType: z.enum(Object.keys(audioExtensions) as [string, ...string[]], "Use MP3, M4A, AAC, OGG, WebM or WAV"),
  size: z.coerce
    .number()
    .int()
    .min(1)
    .max(100 * 1024 * 1024, "Files can be up to 100 MB"),
  name: z.string().max(200),
});

export async function createAudioUploadAction(
  formData: FormData,
): Promise<ActionResult<{ path: string; token: string }>> {
  const parsed = uploadSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid file.");
  const staff = await staffForAction("editor");
  if (!staff) return notAllowed();
  const base =
    parsed.data.name
      .replace(/\.[^.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "recording";
  const path = `${parsed.data.studio}/${base}-${crypto.randomUUID().slice(0, 8)}.${audioExtensions[parsed.data.mimeType]}`;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.storage.from("studio-audio").createSignedUploadUrl(path);
  if (error || !data) {
    console.error("[admin] signed upload failed", error);
    return fail("Couldn’t start the upload. Please try again.");
  }
  return { ok: true, data: { path: data.path, token: data.token } };
}

// ---------------------------------------------------------------------------
// News items: publish or hide drafts from sources that aren't auto-published.
// ---------------------------------------------------------------------------
export async function setNewsItemStatusAction(formData: FormData): Promise<ActionResult> {
  const parsed = statusSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid request.");
  const staff = await staffForAction("editor");
  if (!staff) return notAllowed();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("news_items")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.id)
    .select("id");
  if (error) return dbProblem(error, "news status");
  if (!data.length) return fail("That item no longer exists.");
  refresh();
  return { ok: true, message: parsed.data.status === "published" ? "Published." : "Hidden." };
}

// ---------------------------------------------------------------------------
// Members (admins only)
// ---------------------------------------------------------------------------
const roleSchema = z.object({
  userId: z.uuid(),
  role: z.enum(["admin", "editor"]),
  granted: z.enum(["true", "false"]).transform((v) => v === "true"),
});

export async function setRoleAction(formData: FormData): Promise<ActionResult> {
  const parsed = roleSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid request.");
  const staff = await staffForAction("admin");
  if (!staff) return notAllowed();
  // The database function re-checks admin rights, blocks self-demotion and writes the audit entry.
  const error = await setRole(
    await createSupabaseServerClient(),
    parsed.data.userId,
    parsed.data.role,
    parsed.data.granted,
  );
  if (error) return dbProblem(error, "set role");
  refresh();
  const { role, granted } = parsed.data;
  return { ok: true, message: granted ? `Made ${role}.` : `Removed ${role} role.` };
}

const deleteMemberSchema = z.object({ userId: z.uuid(), confirmEmail: z.string().trim().toLowerCase() });

export async function deleteMemberAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = deleteMemberSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid request.");
  const staff = await staffForAction("admin");
  if (!staff) return notAllowed();
  if (parsed.data.userId === staff.user.id) {
    return fail("You can’t delete your own account here. Use Profile → Privacy instead.");
  }
  const member = await findMember(await createSupabaseServerClient(), parsed.data.userId);
  if (!member) return fail("That member no longer exists.");
  if (member.roles.includes("admin")) return fail("Remove their admin role before deleting the account.");
  if ((member.email ?? "").toLowerCase() !== parsed.data.confirmEmail) {
    return fail("Type the member’s email address exactly to confirm.", { confirmEmail: ["Doesn’t match"] });
  }
  try {
    await deleteAccountCompletely(member.id);
  } catch (err) {
    console.error("[admin] member deletion failed", err);
    return fail("Couldn’t delete the account. Please try again.");
  }
  // The audit entry records who deleted which account id, never the email or any personal data.
  await writeAuditLog({ actorId: staff.user.id, action: "admin.account_deleted", entity: "user", entityId: member.id });
  redirect("/admin/users?deleted=1");
}
