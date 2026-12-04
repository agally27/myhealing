import "server-only";
import type { SupabaseServerClient } from "@/server/db/server";
import { embedQuery } from "./embeddings";

export type LibraryActivity = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  category: string;
  duration_minutes: number;
  energy_required: string;
  best_time: string;
};

const MAX_LIBRARY_ITEMS = 80;

/** Published activities only (RLS also enforces this for members). */
export async function loadLibrary(supabase: SupabaseServerClient): Promise<LibraryActivity[]> {
  const { data, error } = await supabase
    .from("activities")
    .select("id, slug, title, summary, category, duration_minutes, energy_required, best_time")
    .eq("status", "published")
    .order("title")
    .limit(MAX_LIBRARY_ITEMS);
  if (error) throw new Error(`Failed to load activity library: ${error.message}`);
  return data;
}

export function formatLibrary(library: LibraryActivity[]): string {
  if (!library.length) return "<library>\nThe activity library is currently empty.\n</library>";
  return `<library>\nmyhealing activity library (published):\n${library
    .map(
      (a) =>
        `- ${a.title} [slug: ${a.slug}; ${a.category}; ${a.duration_minutes} min; ${a.energy_required} energy; best ${a.best_time}]: ${a.summary}`,
    )
    .join("\n")}\n</library>`;
}

/**
 * Library passages most relevant to the member's message, via pgvector when an
 * embeddings provider is configured. Returns [] otherwise — the full library
 * list above still lets the companion suggest real activities.
 */
export async function relevantPassages(supabase: SupabaseServerClient, query: string): Promise<string[]> {
  const embedding = await embedQuery(query);
  if (!embedding) return [];
  const { data, error } = await supabase.rpc("match_content", {
    query_embedding: JSON.stringify(embedding),
    match_count: 3,
  });
  if (error) {
    console.error("[ai] content match failed", error.message);
    return [];
  }
  return data.filter((row) => row.similarity > 0.3).map((row) => row.chunk);
}
