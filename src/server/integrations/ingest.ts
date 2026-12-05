import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { europePmcUrl, parseEuropePmc } from "./europepmc";
import { parseFeed } from "./feeds";
import { fetchJson, fetchText, IntegrationError, type Fetcher } from "./fetcher";
import { latestEpisodes } from "./podcasts";

/**
 * Scheduled ingest: pulls new items from APPROVED news and research sources,
 * and refreshes episode lists for PUBLISHED podcasts. Runs with the
 * privileged client (from the cron route) and an injectable fetcher so it can
 * be tested against recorded responses.
 */
type Db = SupabaseClient<Database>;

export const NEWS_RETENTION_DAYS = 365;
const ITEMS_PER_SOURCE = 40;
const EPISODES_PER_PODCAST = 20;

export type SourceResult = { name: string; status: "ok" | "error"; fetched: number; added: number; error?: string };
export type PodcastResult = { title: string; status: "ok" | "error" | "skipped"; episodes: number; error?: string };
export type IngestSummary = { sources: SourceResult[]; podcasts: PodcastResult[]; pruned: number };

const describe = (err: unknown) =>
  (err instanceof IntegrationError ? err.message : "Unexpected error while fetching").slice(0, 500);

type Source = Database["public"]["Tables"]["news_sources"]["Row"];

async function itemsFor(source: Source, fetcher: Fetcher, now: Date) {
  if (source.kind === "europepmc") {
    const json = await fetchJson(fetcher, europePmcUrl(source.query ?? "", ITEMS_PER_SOURCE, now), {
      timeoutMs: 30_000,
    });
    return parseEuropePmc(json, now).map((i) => ({ ...i, kind: "research" as const }));
  }
  const xml = await fetchText(fetcher, source.feed_url ?? "", {
    accept: "application/rss+xml, application/atom+xml, application/xml, text/xml",
  });
  return parseFeed(xml, now, ITEMS_PER_SOURCE).map((i) => ({
    ...i,
    kind: source.category as "news" | "research",
    // A research source in RSS (e.g. NIHR Evidence summaries) doesn't say the design.
    studyType: source.category === "research" ? ("other" as const) : null,
    journal: null,
  }));
}

export async function ingestNews(db: Db, fetcher: Fetcher, now = new Date()): Promise<SourceResult[]> {
  const { data: sources, error } = await db.from("news_sources").select("*").eq("enabled", true).order("name");
  if (error) throw new Error(`Failed to load news sources: ${error.message}`);
  const results: SourceResult[] = [];
  for (const source of sources) {
    try {
      const oldest = now.getTime() - NEWS_RETENTION_DAYS * 86_400_000;
      const items = (await itemsFor(source, fetcher, now)).filter((i) => i.publishedAt.getTime() >= oldest);
      const rows = items.map((i) => ({
        source_id: source.id,
        guid: i.guid,
        title: i.title,
        summary: i.summary,
        url: i.url,
        published_at: i.publishedAt.toISOString(),
        kind: i.kind,
        study_type: i.studyType,
        journal: i.journal,
        status: source.auto_publish ? ("published" as const) : ("draft" as const),
      }));
      // Existing items are left alone, so an editor's decision (e.g. archiving) sticks.
      const { data: inserted, error: insertError } = rows.length
        ? await db
            .from("news_items")
            .upsert(rows, { onConflict: "source_id,guid", ignoreDuplicates: true })
            .select("id")
        : { data: [], error: null };
      if (insertError) throw new IntegrationError(`Could not store items: ${insertError.message}`, "parse");
      await db
        .from("news_sources")
        .update({ last_fetched_at: now.toISOString(), last_status: "ok", last_error: null })
        .eq("id", source.id);
      results.push({ name: source.name, status: "ok", fetched: rows.length, added: inserted?.length ?? 0 });
    } catch (err) {
      const message = describe(err);
      await db
        .from("news_sources")
        .update({ last_fetched_at: now.toISOString(), last_status: "error", last_error: message })
        .eq("id", source.id);
      results.push({ name: source.name, status: "error", fetched: 0, added: 0, error: message });
    }
  }
  return results;
}

export async function pruneNews(db: Db, now = new Date()) {
  const cutoff = new Date(now.getTime() - NEWS_RETENTION_DAYS * 86_400_000).toISOString();
  const { data, error } = await db.from("news_items").delete().lt("published_at", cutoff).select("id");
  if (error) throw new Error(`Failed to prune news: ${error.message}`);
  return data.length;
}

export async function refreshPodcasts(db: Db, fetcher: Fetcher, now = new Date()): Promise<PodcastResult[]> {
  const { data: podcasts, error } = await db
    .from("podcasts")
    .select("id, title, provider, external_id")
    .eq("status", "published")
    .order("title");
  if (error) throw new Error(`Failed to load podcasts: ${error.message}`);
  const results: PodcastResult[] = [];
  for (const podcast of podcasts) {
    try {
      const episodes = (
        await latestEpisodes(podcast as { provider: "apple" | "spotify"; external_id: string }, fetcher, now)
      ).slice(0, EPISODES_PER_PODCAST);
      if (episodes.length) {
        const { error: upsertError } = await db.from("podcast_episodes").upsert(
          episodes.map((e) => ({
            podcast_id: podcast.id,
            external_id: e.externalId,
            title: e.title,
            summary: e.summary,
            published_at: e.publishedAt?.toISOString() ?? null,
            duration_seconds: e.durationSeconds,
            external_url: e.externalUrl,
          })),
          { onConflict: "podcast_id,external_id" },
        );
        if (upsertError) throw new IntegrationError(`Could not store episodes: ${upsertError.message}`, "parse");
      }
      await db
        .from("podcasts")
        .update({ episodes_refreshed_at: now.toISOString(), refresh_error: null })
        .eq("id", podcast.id);
      results.push({ title: podcast.title, status: "ok", episodes: episodes.length });
    } catch (err) {
      if (err instanceof IntegrationError && err.code === "unconfigured") {
        results.push({ title: podcast.title, status: "skipped", episodes: 0, error: err.message });
        continue;
      }
      const message = describe(err);
      await db.from("podcasts").update({ refresh_error: message }).eq("id", podcast.id);
      results.push({ title: podcast.title, status: "error", episodes: 0, error: message });
    }
  }
  return results;
}

export async function runIngest(db: Db, fetcher: Fetcher, now = new Date()): Promise<IngestSummary> {
  const sources = await ingestNews(db, fetcher, now);
  const pruned = await pruneNews(db, now);
  const podcasts = await refreshPodcasts(db, fetcher, now);
  return { sources, podcasts, pruned };
}
