// LOCAL DEVELOPMENT ONLY: publish the draft seed content so the app can be
// previewed end-to-end. Refuses to run against anything but a local Supabase.
// Hosted environments must have content reviewed and published by an editor.
import { existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.SUPABASE_SECRET_KEY ?? "";
if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(url)) {
  console.error(`Refusing to publish seed content: ${url || "(no URL)"} is not a local Supabase.`);
  process.exit(1);
}
const admin = createClient(url, key, { auth: { persistSession: false } });
const now = new Date().toISOString();
// Articles and therapies can't be published without a named reviewer. Locally,
// that field says plainly that nobody has reviewed them.
const unreviewed = { reviewed_by: "Local preview only: NOT reviewed", reviewed_at: now.slice(0, 10) };
for (const table of ["activities", "affirmations", "recipes", "articles", "natural_therapies", "challenges"]) {
  // Recipes can't be published unless allergens are marked reviewed; locally only, the seed's are.
  const extra =
    table === "recipes"
      ? { allergens_reviewed: true }
      : table === "articles" || table === "natural_therapies"
        ? unreviewed
        : {};
  const { data, error } = await admin
    .from(table)
    .update({
      status: "published",
      published_at: now,
      review_note: "Published locally for development preview",
      ...extra,
    })
    .eq("status", "draft")
    .like("review_note", "Seed draft%")
    .select("id");
  if (error) throw error;
  console.log(`${table}: published ${data.length} seed drafts (local only)`);
}
