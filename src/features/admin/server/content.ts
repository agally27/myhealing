import "server-only";
import type { SupabaseServerClient } from "@/server/db/server";
import type { ChildKind, ContentStatus, ContentType } from "../content-types";

/*
 * Generic content access for the admin portal. Queries go through the
 * member's own client, so Row Level Security (editors only) applies to every
 * read and write. Table names come only from the fixed content-type list.
 */

type Row = Record<string, unknown> & { id: string };
// The table is chosen from a fixed list at runtime; the typed client can't follow that.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const from = (supabase: SupabaseServerClient, table: ContentType["table"]) => (supabase as any).from(table);

export type ListItem = {
  id: string;
  title: string;
  status: ContentStatus | null;
  enabled?: boolean;
  updated_at: string;
  published_at: string | null;
  extra?: string | null;
};

export async function listItems(
  supabase: SupabaseServerClient,
  type: ContentType,
  filter: { status?: ContentStatus; q?: string },
): Promise<ListItem[]> {
  const cols = ["id", type.titleField, "updated_at"];
  if (type.statusful) cols.push("status", "published_at");
  else cols.push("enabled", "last_status", "last_error");
  let query = from(supabase, type.table).select(cols.join(", ")).order("updated_at", { ascending: false }).limit(200);
  if (type.statusful && filter.status) query = query.eq("status", filter.status);
  if (filter.q) query = query.ilike(type.titleField, `%${filter.q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`);
  const { data, error } = await query;
  if (error) throw error;
  return (data as Row[]).map((r) => ({
    id: r.id,
    title: String(r[type.titleField] ?? ""),
    status: (r.status as ContentStatus | undefined) ?? null,
    enabled: r.enabled as boolean | undefined,
    updated_at: String(r.updated_at),
    published_at: (r.published_at as string | null | undefined) ?? null,
    extra: type.statusful
      ? null
      : r.last_status === "error"
        ? `Last fetch failed: ${String(r.last_error ?? "")}`
        : null,
  }));
}

export async function getItem(supabase: SupabaseServerClient, type: ContentType, id: string): Promise<Row | null> {
  const { data, error } = await from(supabase, type.table).select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data as Row | null;
}

export async function getChildren(supabase: SupabaseServerClient, type: ContentType, id: string) {
  if (!type.children) return [];
  const table =
    type.children === "ingredients"
      ? "recipe_ingredients"
      : type.children === "days"
        ? "challenge_days"
        : "content_references";
  const parent =
    type.children === "ingredients"
      ? "recipe_id"
      : type.children === "days"
        ? "challenge_id"
        : type.table === "articles"
          ? "article_id"
          : "therapy_id";
  const order = type.children === "days" ? "day_number" : "position";
  const { data, error } = await (supabase as any).from(table).select("*").eq(parent, id).order(order); // eslint-disable-line @typescript-eslint/no-explicit-any
  if (error) throw error;
  return data as Record<string, unknown>[];
}

export async function insertItem(
  supabase: SupabaseServerClient,
  type: ContentType,
  values: Record<string, unknown>,
  authorId: string,
) {
  const extra =
    type.table === "articles" || type.table === "natural_therapies" || type.table === "affirmations"
      ? { author_id: authorId }
      : {};
  const { data, error } = await from(supabase, type.table)
    .insert({ ...values, ...extra })
    .select("id")
    .single();
  return { id: (data as { id: string } | null)?.id ?? null, error };
}

export async function updateItem(
  supabase: SupabaseServerClient,
  type: ContentType,
  id: string,
  values: Record<string, unknown>,
) {
  const { data, error } = await from(supabase, type.table).update(values).eq("id", id).select("id");
  return { found: Boolean((data as unknown[] | null)?.length), error };
}

export async function setStatus(
  supabase: SupabaseServerClient,
  type: ContentType,
  id: string,
  status: ContentStatus,
  current: { published_at: string | null },
) {
  const values: Record<string, unknown> = { status };
  if (status === "published") values.published_at = current.published_at ?? new Date().toISOString();
  const { data, error } = await from(supabase, type.table).update(values).eq("id", id).select("id");
  return { found: Boolean((data as unknown[] | null)?.length), error };
}

export async function deleteItem(supabase: SupabaseServerClient, type: ContentType, id: string) {
  const { data, error } = await from(supabase, type.table).delete().eq("id", id).select("id");
  return { found: Boolean((data as unknown[] | null)?.length), error };
}

export async function replaceChildren(
  supabase: SupabaseServerClient,
  type: ContentType,
  kind: ChildKind,
  id: string,
  rows: Record<string, unknown>[],
) {
  if (kind === "ingredients")
    return (await supabase.rpc("replace_recipe_ingredients", { p_recipe: id, p_rows: rows as never })).error;
  if (kind === "days")
    return (await supabase.rpc("replace_challenge_days", { p_challenge: id, p_rows: rows as never })).error;
  const article = type.table === "articles" ? id : null;
  const therapy = type.table === "natural_therapies" ? id : null;
  return (
    await supabase.rpc("replace_content_references", {
      p_article: article as string,
      p_therapy: therapy as string,
      p_rows: rows as never,
    })
  ).error;
}

/** Draft / published / archived counts for the overview. */
export async function statusCounts(supabase: SupabaseServerClient, type: ContentType) {
  const counts: Record<ContentStatus, number> = { draft: 0, published: 0, archived: 0 };
  if (!type.statusful) return counts;
  await Promise.all(
    (Object.keys(counts) as ContentStatus[]).map(async (s) => {
      const { count, error } = await from(supabase, type.table)
        .select("id", { count: "exact", head: true })
        .eq("status", s);
      if (error) throw error;
      counts[s] = count ?? 0;
    }),
  );
  return counts;
}

export async function activityOptions(supabase: SupabaseServerClient) {
  const { data, error } = await supabase.from("activities").select("id, title, status").order("title");
  if (error) throw error;
  return data.map((a) => ({ value: a.id, label: a.status === "published" ? a.title : `${a.title} (${a.status})` }));
}
