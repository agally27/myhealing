import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { runIngest } from "@/server/integrations/ingest";
import type { Fetcher } from "@/server/integrations/fetcher";
import type { Database } from "@/types/database";

// The ingest job runs end to end against the local database, with every HTTP
// request answered from recorded fixtures. Nothing touches the network.

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(url)) throw new Error("Integration tests need a local Supabase.");
const db = createClient<Database>(url, process.env.SUPABASE_SECRET_KEY ?? "", { auth: { persistSession: false } });

const fixture = (name: string) => readFileSync(join(__dirname, "../fixtures/ingest", name), "utf8");
const NOW = new Date("2026-12-05T09:00:00Z");
const PREFIX = "itest-ingest";

const routes: [RegExp, string | (() => Response)][] = [
  [/^https:\/\/feeds\.test\/nihr$/, fixture("nihr-evidence.rss.xml")],
  [/^https:\/\/feeds\.test\/dhsc$/, fixture("dhsc.atom.xml")],
  [/^https:\/\/feeds\.test\/broken$/, () => new Response("Service unavailable", { status: 503 })],
  [/^https:\/\/www\.ebi\.ac\.uk\/europepmc\//, fixture("europepmc.json")],
  [/^https:\/\/itunes\.apple\.com\/lookup\?id=1493806566&entity=podcastEpisode/, fixture("apple-lookup.json")],
];
const requested: string[] = [];
const fixtureFetcher: Fetcher = async (input) => {
  requested.push(input);
  const match = routes.find(([pattern]) => pattern.test(input));
  if (!match) throw new TypeError(`No fixture for ${input}`);
  return typeof match[1] === "string" ? new Response(match[1]) : match[1]();
};

async function cleanUp() {
  await db.from("news_sources").delete().like("name", `${PREFIX}%`);
  await db.from("podcasts").delete().like("title", `${PREFIX}%`);
}

// Only this test's sources and podcasts may be active while it runs; others
// are paused and restored afterwards.
let enabledBefore: string[] = [];
let publishedBefore: string[] = [];
beforeAll(async () => {
  await cleanUp();
  const { data: sources } = await db.from("news_sources").select("id").eq("enabled", true);
  enabledBefore = (sources ?? []).map((s) => s.id);
  if (enabledBefore.length) await db.from("news_sources").update({ enabled: false }).in("id", enabledBefore);
  const { data: podcasts } = await db.from("podcasts").select("id").eq("status", "published");
  publishedBefore = (podcasts ?? []).map((p) => p.id);
  if (publishedBefore.length) await db.from("podcasts").update({ status: "draft" }).in("id", publishedBefore);
});
afterAll(async () => {
  await cleanUp();
  if (enabledBefore.length) await db.from("news_sources").update({ enabled: true }).in("id", enabledBefore);
  if (publishedBefore.length) await db.from("podcasts").update({ status: "published" }).in("id", publishedBefore);
});
beforeEach(() => {
  requested.length = 0;
});

describe("scheduled ingest against recorded fixtures", () => {
  it("stores items from approved sources only, labelled and deduplicated", async () => {
    const { error } = await db.from("news_sources").insert(
      [
        {
          name: `${PREFIX} NIHR`,
          kind: "rss",
          category: "research",
          feed_url: "https://feeds.test/nihr",
          enabled: true,
        },
        {
          name: `${PREFIX} DHSC`,
          kind: "rss",
          category: "news",
          feed_url: "https://feeds.test/dhsc",
          enabled: true,
          auto_publish: true,
        },
        { name: `${PREFIX} EPMC`, kind: "europepmc", category: "research", query: "mindfulness", enabled: true },
        {
          name: `${PREFIX} broken`,
          kind: "rss",
          category: "news",
          feed_url: "https://feeds.test/broken",
          enabled: true,
        },
        {
          name: `${PREFIX} proposed`,
          kind: "rss",
          category: "news",
          feed_url: "https://feeds.test/never",
          enabled: false,
        },
      ],
      { defaultToNull: false },
    );
    expect(error).toBeNull();

    const summary = await runIngest(db, fixtureFetcher, NOW);
    const byName = Object.fromEntries(summary.sources.map((s) => [s.name.replace(`${PREFIX} `, ""), s]));
    expect(Object.keys(byName).sort()).toEqual(["DHSC", "EPMC", "NIHR", "broken"]);
    expect(requested.some((u) => u.includes("never"))).toBe(false);

    // Feed items older than the retention window are not stored.
    expect(byName.NIHR).toMatchObject({ status: "ok", fetched: 0, added: 0 });
    expect(byName.DHSC).toMatchObject({ status: "ok", fetched: 20, added: 20 });
    expect(byName.EPMC).toMatchObject({ status: "ok", fetched: 8, added: 8 });
    expect(byName.broken).toMatchObject({ status: "error", added: 0 });
    expect(byName.broken.error).toBe("feeds.test answered 503");

    const { data: sources } = await db
      .from("news_sources")
      .select("name, last_status, last_error, last_fetched_at")
      .like("name", `${PREFIX}%`)
      .order("name");
    expect(sources!.find((s) => s.name.endsWith("broken"))).toMatchObject({
      last_status: "error",
      last_error: "feeds.test answered 503",
    });
    expect(sources!.find((s) => s.name.endsWith("proposed"))!.last_fetched_at).toBeNull();

    const { data: items } = await db
      .from("news_items")
      .select("title, kind, study_type, status, url, published_at, source:news_sources!inner(name)")
      .like("source.name", `${PREFIX}%`);
    const dhsc = items!.filter((i) => i.source.name.endsWith("DHSC"));
    const epmc = items!.filter((i) => i.source.name.endsWith("EPMC"));
    // Auto-publish sources go live; others wait for an editor.
    expect(dhsc.every((i) => i.status === "published" && i.kind === "news" && i.study_type === null)).toBe(true);
    expect(epmc.every((i) => i.status === "draft" && i.kind === "research")).toBe(true);
    expect(epmc.filter((i) => i.study_type === "meta-analysis")).toHaveLength(1);
    expect(items!.every((i) => new Date(i.published_at) <= NOW)).toBe(true);

    // A second run adds nothing new.
    const again = await runIngest(db, fixtureFetcher, NOW);
    expect(again.sources.filter((s) => s.status === "ok").map((s) => s.added)).toEqual([0, 0, 0]);
  });

  it("keeps an editor's decision when the same item is fetched again", async () => {
    const { data: item } = await db
      .from("news_items")
      .select("id, source:news_sources!inner(name)")
      .like("source.name", `${PREFIX} DHSC`)
      .limit(1)
      .single();
    await db.from("news_items").update({ status: "archived" }).eq("id", item!.id);
    await runIngest(db, fixtureFetcher, NOW);
    const { data } = await db.from("news_items").select("status").eq("id", item!.id).single();
    expect(data!.status).toBe("archived");
  });

  it("prunes items past the retention window", async () => {
    const { data: source } = await db.from("news_sources").select("id").eq("name", `${PREFIX} DHSC`).single();
    const { data: old, error } = await db
      .from("news_items")
      .insert({
        source_id: source!.id,
        guid: "itest-old",
        title: "Old item",
        url: "https://example.org/old",
        kind: "news",
        published_at: new Date(NOW.getTime() - 400 * 86_400_000).toISOString(),
      })
      .select("id")
      .single();
    expect(error).toBeNull();
    const summary = await runIngest(db, fixtureFetcher, NOW);
    expect(summary.pruned).toBeGreaterThanOrEqual(1);
    const { data: gone } = await db.from("news_items").select("id").eq("id", old!.id);
    expect(gone).toEqual([]);
    const { count } = await db
      .from("news_items")
      .select("id", { count: "exact", head: true })
      .eq("source_id", source!.id);
    expect(count).toBe(20);
  });

  it("refreshes episodes for published podcasts and skips Spotify when it isn't configured", async () => {
    const { error } = await db.from("podcasts").insert(
      [
        {
          provider: "apple",
          external_id: "1493806566",
          title: `${PREFIX} Mindfulness For Beginners`,
          external_url: "https://podcasts.apple.com/gb/podcast/mindfulness-for-beginners/id1493806566",
          status: "published",
          published_at: NOW.toISOString(),
        },
        {
          provider: "spotify",
          external_id: "4rOoJ6Egrf8K2IrywzwOMk",
          title: `${PREFIX} Spotify show`,
          external_url: "https://open.spotify.com/show/4rOoJ6Egrf8K2IrywzwOMk",
          status: "published",
          published_at: NOW.toISOString(),
        },
        {
          provider: "apple",
          external_id: "999",
          title: `${PREFIX} Draft show`,
          external_url: "https://podcasts.apple.com/gb/podcast/x/id999",
        },
      ],
      { defaultToNull: false },
    );
    expect(error).toBeNull();
    const saved = { id: process.env.SPOTIFY_CLIENT_ID, secret: process.env.SPOTIFY_CLIENT_SECRET };
    delete process.env.SPOTIFY_CLIENT_ID;
    delete process.env.SPOTIFY_CLIENT_SECRET;
    try {
      const summary = await runIngest(db, fixtureFetcher, NOW);
      expect(summary.podcasts).toEqual([
        { title: `${PREFIX} Mindfulness For Beginners`, status: "ok", episodes: 5 },
        { title: `${PREFIX} Spotify show`, status: "skipped", episodes: 0, error: "Spotify is not configured" },
      ]);
      expect(requested.some((u) => u.includes("id=999"))).toBe(false);
    } finally {
      if (saved.id) process.env.SPOTIFY_CLIENT_ID = saved.id;
      if (saved.secret) process.env.SPOTIFY_CLIENT_SECRET = saved.secret;
    }
    const { data: episodes } = await db
      .from("podcast_episodes")
      .select("title, external_url, duration_seconds, podcast:podcasts!inner(title)")
      .like("podcast.title", `${PREFIX}%`);
    expect(episodes).toHaveLength(5);
    expect(episodes!.every((e) => e.external_url.startsWith("https://podcasts.apple.com/"))).toBe(true);

    // Re-running updates rather than duplicating.
    await runIngest(db, fixtureFetcher, NOW);
    const { count } = await db
      .from("podcast_episodes")
      .select("id, podcast:podcasts!inner(title)", { count: "exact", head: true })
      .like("podcast.title", `${PREFIX}%`);
    expect(count).toBe(5);
  });
});
