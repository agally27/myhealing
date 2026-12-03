import "server-only";
import type { SupabaseServerClient } from "@/server/db/server";
import type { EntryInput, JournalFilters } from "../schemas";

export const JOURNAL_BUCKET = "journal-media";
const PAGE_SIZE = 30;

const listColumns = `id, entry_date, entry_type, title, body, mood, is_favourite, is_private, created_at,
  journal_entry_tags ( journal_tags ( name ) ), journal_media ( count )`;

type Row = {
  journal_entry_tags: { journal_tags: { name: string } | null }[];
  journal_media: { count: number }[];
};

function shape<T extends Row>(row: T) {
  const { journal_entry_tags, journal_media, ...rest } = row;
  return {
    ...rest,
    tags: journal_entry_tags.flatMap((t) => (t.journal_tags ? [t.journal_tags.name] : [])).sort(),
    photoCount: journal_media[0]?.count ?? 0,
  };
}

export async function listEntries(supabase: SupabaseServerClient, userId: string, filters: JournalFilters) {
  let query = supabase
    .from("journal_entries")
    .select(listColumns)
    .eq("user_id", userId)
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(PAGE_SIZE);

  if (filters.q) query = query.textSearch("search_vector", filters.q, { type: "websearch", config: "english" });
  if (filters.favourites) query = query.eq("is_favourite", true);
  if (filters.date) query = query.eq("entry_date", filters.date);
  if (filters.tag) {
    const { data: tagged, error } = await supabase
      .from("journal_entry_tags")
      .select("entry_id, journal_tags!inner(name)")
      .eq("user_id", userId)
      .eq("journal_tags.name", filters.tag);
    if (error) throw new Error(`Failed to filter by tag: ${error.message}`);
    query = query.in(
      "id",
      tagged.map((t) => t.entry_id),
    );
  }

  const { data, error } = await query;
  if (error) throw new Error(`Failed to load journal: ${error.message}`);
  return data.map(shape);
}

export type JournalListEntry = Awaited<ReturnType<typeof listEntries>>[number];

export async function getEntry(supabase: SupabaseServerClient, userId: string, entryId: string) {
  const { data, error } = await supabase
    .from("journal_entries")
    .select(listColumns)
    .eq("user_id", userId)
    .eq("id", entryId)
    .maybeSingle();
  if (error) throw new Error(`Failed to load entry: ${error.message}`);
  return data ? shape(data) : null;
}

export async function listTags(supabase: SupabaseServerClient, userId: string) {
  const { data, error } = await supabase
    .from("journal_tags")
    .select("name, journal_entry_tags(count)")
    .eq("user_id", userId)
    .order("name");
  if (error) throw new Error(`Failed to load tags: ${error.message}`);
  return data.filter((t) => (t.journal_entry_tags[0]?.count ?? 0) > 0).map((t) => t.name);
}

/** Entry counts per day for a calendar month (inclusive range). */
export async function entryCountsByDate(supabase: SupabaseServerClient, userId: string, from: string, to: string) {
  const { data, error } = await supabase
    .from("journal_entries")
    .select("entry_date")
    .eq("user_id", userId)
    .gte("entry_date", from)
    .lte("entry_date", to);
  if (error) throw new Error(`Failed to load calendar: ${error.message}`);
  const counts = new Map<string, number>();
  for (const row of data) counts.set(row.entry_date, (counts.get(row.entry_date) ?? 0) + 1);
  return counts;
}

export async function countEntriesSince(supabase: SupabaseServerClient, userId: string, fromDate: string) {
  const { data, error } = await supabase
    .from("journal_entries")
    .select("entry_date")
    .eq("user_id", userId)
    .gte("entry_date", fromDate);
  if (error) throw new Error(`Failed to load journal: ${error.message}`);
  return data.map((r) => r.entry_date);
}

function toRow(input: EntryInput) {
  return {
    entry_date: input.entryDate,
    entry_type: input.entryType,
    title: input.title,
    body: input.body,
    mood: input.mood,
    is_private: input.isPrivate,
  };
}

export async function createEntry(supabase: SupabaseServerClient, userId: string, input: EntryInput) {
  const { data, error } = await supabase
    .from("journal_entries")
    .insert({ user_id: userId, ...toRow(input) })
    .select("id")
    .single();
  if (error) throw new Error(`Failed to save entry: ${error.message}`);
  await setTags(supabase, data.id, input.tags);
  return data.id;
}

export async function updateEntry(supabase: SupabaseServerClient, userId: string, entryId: string, input: EntryInput) {
  const { data, error } = await supabase
    .from("journal_entries")
    .update(toRow(input))
    .eq("id", entryId)
    .eq("user_id", userId)
    .select("id");
  if (error) throw new Error(`Failed to save entry: ${error.message}`);
  if (data.length === 0) return false;
  await setTags(supabase, entryId, input.tags);
  return true;
}

async function setTags(supabase: SupabaseServerClient, entryId: string, tags: string[]) {
  const { error } = await supabase.rpc("set_journal_entry_tags", { p_entry_id: entryId, p_tags: tags });
  if (error) throw new Error(`Failed to save tags: ${error.message}`);
}

export async function setFavourite(supabase: SupabaseServerClient, userId: string, entryId: string, value: boolean) {
  const { error } = await supabase
    .from("journal_entries")
    .update({ is_favourite: value })
    .eq("id", entryId)
    .eq("user_id", userId);
  if (error) throw new Error(`Failed to update entry: ${error.message}`);
}

/** Delete the entry's photos from storage first, then the entry (rows cascade). */
export async function deleteEntry(supabase: SupabaseServerClient, userId: string, entryId: string) {
  const media = await listMedia(supabase, userId, entryId);
  if (media.length > 0) {
    const { error } = await supabase.storage.from(JOURNAL_BUCKET).remove(media.map((m) => m.storage_path));
    if (error) throw new Error(`Failed to delete photos: ${error.message}`);
  }
  const { error } = await supabase.from("journal_entries").delete().eq("id", entryId).eq("user_id", userId);
  if (error) throw new Error(`Failed to delete entry: ${error.message}`);
}

// ---------------------------------------------------------------------------
// Photos
// ---------------------------------------------------------------------------
export async function listMedia(supabase: SupabaseServerClient, userId: string, entryId: string) {
  const { data, error } = await supabase
    .from("journal_media")
    .select("id, storage_path, mime_type, created_at")
    .eq("user_id", userId)
    .eq("entry_id", entryId)
    .order("created_at");
  if (error) throw new Error(`Failed to load photos: ${error.message}`);
  return data;
}

/** Short-lived signed URLs; the bucket is private. */
export async function listMediaWithUrls(supabase: SupabaseServerClient, userId: string, entryId: string) {
  const media = await listMedia(supabase, userId, entryId);
  if (media.length === 0) return [];
  const { data, error } = await supabase.storage.from(JOURNAL_BUCKET).createSignedUrls(
    media.map((m) => m.storage_path),
    60 * 60,
  );
  if (error) throw new Error(`Failed to load photos: ${error.message}`);
  return media.map((m, i) => ({ id: m.id, url: data[i]?.signedUrl ?? null }));
}

export async function addMedia(
  supabase: SupabaseServerClient,
  userId: string,
  entryId: string,
  file: { bytes: Uint8Array; mimeType: "image/jpeg" | "image/png" | "image/webp"; extension: string },
) {
  const path = `${userId}/${entryId}/${crypto.randomUUID()}.${file.extension}`;
  const { error: uploadError } = await supabase.storage
    .from(JOURNAL_BUCKET)
    .upload(path, file.bytes, { contentType: file.mimeType, upsert: false });
  if (uploadError) throw new Error(`Failed to upload photo: ${uploadError.message}`);

  const { error } = await supabase.from("journal_media").insert({
    user_id: userId,
    entry_id: entryId,
    storage_path: path,
    mime_type: file.mimeType,
    size_bytes: file.bytes.byteLength,
  });
  if (error) {
    // Never leave an orphaned object behind.
    await supabase.storage.from(JOURNAL_BUCKET).remove([path]);
    throw new Error(`Failed to save photo: ${error.message}`);
  }
}

export async function removeMedia(supabase: SupabaseServerClient, userId: string, mediaId: string) {
  const { data, error } = await supabase
    .from("journal_media")
    .select("storage_path")
    .eq("id", mediaId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(`Failed to load photo: ${error.message}`);
  if (!data) return;
  const { error: storageError } = await supabase.storage.from(JOURNAL_BUCKET).remove([data.storage_path]);
  if (storageError) throw new Error(`Failed to delete photo: ${storageError.message}`);
  const { error: rowError } = await supabase.from("journal_media").delete().eq("id", mediaId).eq("user_id", userId);
  if (rowError) throw new Error(`Failed to delete photo: ${rowError.message}`);
}
