// Index published editorial content for the AI companion's retrieval (pgvector).
// Usage: npm run ai:embed [-- --dry-run]
// Needs NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY and VOYAGE_API_KEY.
// Only published content is embedded; member data is never sent.
import { existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const dryRun = process.argv.includes("--dry-run");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
const voyageKey = process.env.VOYAGE_API_KEY;
const MODEL = "voyage-3.5";
const BATCH = 32;

if (!url || !secret) {
  console.error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY are required.");
  process.exit(1);
}
if (!voyageKey && !dryRun) {
  console.error("VOYAGE_API_KEY is not set. Retrieval is optional: the companion works without it.");
  process.exit(1);
}

const admin = createClient(url, secret, { auth: { persistSession: false } });

const { data: activities, error } = await admin
  .from("activities")
  .select("id, title, summary, instructions, category, duration_minutes")
  .eq("status", "published");
if (error) throw error;

const { data: existing, error: existingError } = await admin
  .from("content_embeddings")
  .select("content_id, chunk, model")
  .eq("content_type", "activity");
if (existingError) throw existingError;
const stored = new Map(existing.map((row) => [row.content_id, row]));

const chunkFor = (a) =>
  `${a.title} (${a.category}, ${a.duration_minutes} min)\n${a.summary}\n${a.instructions}`.slice(0, 4000);
const changed = activities.filter((a) => {
  const row = stored.get(a.id);
  return !row || row.chunk !== chunkFor(a) || row.model !== MODEL;
});
const publishedIds = new Set(activities.map((a) => a.id));
const stale = existing.filter((row) => !publishedIds.has(row.content_id)).map((row) => row.content_id);

console.log(`${activities.length} published activities; ${changed.length} to embed; ${stale.length} stale to remove.`);
if (dryRun) process.exit(0);

async function embed(texts) {
  const response = await fetch("https://api.voyageai.com/v1/embeddings", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${voyageKey}` },
    body: JSON.stringify({ input: texts, model: MODEL, input_type: "document", output_dimension: 1024 }),
  });
  if (!response.ok) throw new Error(`Voyage request failed: ${response.status} ${await response.text()}`);
  const body = await response.json();
  return body.data.sort((a, b) => a.index - b.index).map((d) => d.embedding);
}

for (let i = 0; i < changed.length; i += BATCH) {
  const batch = changed.slice(i, i + BATCH);
  const vectors = await embed(batch.map(chunkFor));
  const { error: upsertError } = await admin.from("content_embeddings").upsert(
    batch.map((a, j) => ({
      content_type: "activity",
      content_id: a.id,
      chunk_index: 0,
      chunk: chunkFor(a),
      model: MODEL,
      embedding: JSON.stringify(vectors[j]),
      updated_at: new Date().toISOString(),
    })),
    { onConflict: "content_type,content_id,chunk_index" },
  );
  if (upsertError) throw upsertError;
  console.log(`Embedded ${Math.min(i + BATCH, changed.length)} / ${changed.length}`);
}

if (stale.length) {
  const { error: deleteError } = await admin.from("content_embeddings").delete().in("content_id", stale);
  if (deleteError) throw deleteError;
}
console.log("Done.");
