import "server-only";
import type { SupabaseServerClient } from "@/server/db/server";
import type { AffirmationCategory, ArticleTopic, EvidenceLevel } from "../options";
import type { SavableType } from "../schemas";

export type Reference = { id: string; position: number; citation: string; url: string | null };
const byPosition = (refs: Reference[]) => [...refs].sort((a, b) => a.position - b.position);

// ---------------------------------------------------------------------------
// Library
// ---------------------------------------------------------------------------
const ARTICLE_SUMMARY =
  "id, slug, title, summary, topic, evidence_level, author_name, featured, published_at, body" as const;

export type ArticleSummary = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  topic: ArticleTopic;
  evidence_level: EvidenceLevel | null;
  author_name: string | null;
  featured: boolean;
  published_at: string | null;
  body: string;
};

/** Published articles, optionally by topic or matching a search. */
export async function listArticles(
  supabase: SupabaseServerClient,
  { topic, query }: { topic?: ArticleTopic | null; query?: string | null } = {},
): Promise<ArticleSummary[]> {
  let q = supabase.from("articles").select(ARTICLE_SUMMARY).eq("status", "published");
  if (topic) q = q.eq("topic", topic);
  if (query) q = q.textSearch("search", query, { type: "websearch", config: "english" });
  const { data, error } = await q
    .order("featured", { ascending: false })
    .order("published_at", { ascending: false })
    .limit(100);
  if (error) throw new Error(`Failed to load articles: ${error.message}`);
  return data as ArticleSummary[];
}

export async function getArticle(supabase: SupabaseServerClient, slug: string) {
  const { data, error } = await supabase
    .from("articles")
    .select(
      "id, slug, title, summary, body, topic, evidence_level, author_name, reviewed_by, reviewed_at, published_at, updated_at, references:content_references(id, position, citation, url)",
    )
    .eq("status", "published")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`Failed to load article: ${error.message}`);
  if (!data) return null;
  return {
    ...data,
    topic: data.topic as ArticleTopic,
    evidence_level: data.evidence_level as EvidenceLevel | null,
    references: byPosition(data.references),
  };
}

// ---------------------------------------------------------------------------
// Natural therapies
// ---------------------------------------------------------------------------
export async function listTherapies(supabase: SupabaseServerClient) {
  const { data, error } = await supabase
    .from("natural_therapies")
    .select("id, slug, name, summary, evidence_level")
    .eq("status", "published")
    .order("name");
  if (error) throw new Error(`Failed to load therapies: ${error.message}`);
  return data as { id: string; slug: string; name: string; summary: string; evidence_level: EvidenceLevel }[];
}

export async function getTherapy(supabase: SupabaseServerClient, slug: string) {
  const { data, error } = await supabase
    .from("natural_therapies")
    .select(
      "id, slug, name, summary, overview, evidence_level, evidence_summary, what_to_expect, safety, practitioner_advice, reviewed_by, reviewed_at, updated_at, references:content_references(id, position, citation, url)",
    )
    .eq("status", "published")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`Failed to load therapy: ${error.message}`);
  if (!data) return null;
  return { ...data, evidence_level: data.evidence_level as EvidenceLevel, references: byPosition(data.references) };
}

// ---------------------------------------------------------------------------
// News and research
// ---------------------------------------------------------------------------
export async function listNews(supabase: SupabaseServerClient, kind: "news" | "research" | null, limit = 30) {
  let q = supabase
    .from("news_items")
    .select("id, title, summary, url, published_at, kind, study_type, journal, source:news_sources(name, homepage)")
    .eq("status", "published");
  if (kind) q = q.eq("kind", kind);
  const { data, error } = await q.order("published_at", { ascending: false }).limit(limit);
  if (error) throw new Error(`Failed to load news: ${error.message}`);
  return data;
}

// ---------------------------------------------------------------------------
// Podcasts
// ---------------------------------------------------------------------------
const PODCAST_FIELDS =
  "id, provider, external_id, title, publisher, description, artwork_url, external_url, editor_note";

export async function listPodcasts(supabase: SupabaseServerClient) {
  const { data, error } = await supabase
    .from("podcasts")
    .select(PODCAST_FIELDS)
    .eq("status", "published")
    .order("title");
  if (error) throw new Error(`Failed to load podcasts: ${error.message}`);
  return data;
}

export async function getPodcast(supabase: SupabaseServerClient, id: string) {
  const { data, error } = await supabase
    .from("podcasts")
    .select(
      `${PODCAST_FIELDS}, episodes_refreshed_at, episodes:podcast_episodes(id, title, summary, published_at, duration_seconds, external_url)`,
    )
    .eq("status", "published")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Failed to load podcast: ${error.message}`);
  if (!data) return null;
  const episodes = [...data.episodes].sort((a, b) => (b.published_at ?? "").localeCompare(a.published_at ?? ""));
  return { ...data, episodes };
}

/** Every podcast, for editors (RLS returns drafts only to editors). */
export async function listAllPodcasts(supabase: SupabaseServerClient) {
  const { data, error } = await supabase
    .from("podcasts")
    .select(`${PODCAST_FIELDS}, status, refresh_error, episodes_refreshed_at`)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Failed to load podcasts: ${error.message}`);
  return data;
}

// ---------------------------------------------------------------------------
// Saved items (favourites)
// ---------------------------------------------------------------------------
export async function savedIds(supabase: SupabaseServerClient, userId: string, contentType: SavableType) {
  const { data, error } = await supabase
    .from("favourites")
    .select("content_id")
    .eq("user_id", userId)
    .eq("content_type", contentType);
  if (error) throw new Error(`Failed to load saved items: ${error.message}`);
  return new Set(data.map((f) => f.content_id));
}

export async function setSaved(
  supabase: SupabaseServerClient,
  userId: string,
  contentType: SavableType,
  contentId: string,
  saved: boolean,
) {
  const { error } = saved
    ? await supabase
        .from("favourites")
        .upsert(
          { user_id: userId, content_type: contentType, content_id: contentId },
          { onConflict: "user_id,content_type,content_id", ignoreDuplicates: true },
        )
    : await supabase
        .from("favourites")
        .delete()
        .eq("user_id", userId)
        .eq("content_type", contentType)
        .eq("content_id", contentId);
  if (error) throw new Error(`Failed to update saved item: ${error.message}`);
}

/** Whether a published item of this type exists (so favourites can't point at drafts). */
export async function isPublished(supabase: SupabaseServerClient, contentType: SavableType, id: string) {
  const table = contentType === "article" ? "articles" : contentType === "therapy" ? "natural_therapies" : "podcasts";
  const { data, error } = await supabase.from(table).select("id").eq("id", id).eq("status", "published").maybeSingle();
  if (error) throw new Error(`Failed to check item: ${error.message}`);
  return Boolean(data);
}

// ---------------------------------------------------------------------------
// Affirmations
// ---------------------------------------------------------------------------
export type Affirmation = { id: string; body: string; category: AffirmationCategory };

export async function listAffirmations(supabase: SupabaseServerClient, category: AffirmationCategory | null) {
  let q = supabase.from("affirmations").select("id, body, category").eq("status", "published");
  if (category) q = q.eq("category", category);
  const { data, error } = await q.order("category").order("body").limit(200);
  if (error) throw new Error(`Failed to load affirmations: ${error.message}`);
  return data as Affirmation[];
}

export async function getAffirmation(supabase: SupabaseServerClient, id: string) {
  const { data, error } = await supabase
    .from("affirmations")
    .select("id, body, category")
    .eq("status", "published")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Failed to load affirmation: ${error.message}`);
  return data as Affirmation | null;
}

export async function listUserAffirmations(supabase: SupabaseServerClient, userId: string) {
  const { data, error } = await supabase
    .from("user_affirmations")
    .select("id, body, affirmation_id, created_at, affirmation:affirmations(id, body, category)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Failed to load your affirmations: ${error.message}`);
  return data;
}

export async function getUserAffirmation(supabase: SupabaseServerClient, userId: string, id: string) {
  const { data, error } = await supabase
    .from("user_affirmations")
    .select("id, body")
    .eq("user_id", userId)
    .eq("id", id)
    .not("body", "is", null)
    .maybeSingle();
  if (error) throw new Error(`Failed to load affirmation: ${error.message}`);
  return data as { id: string; body: string } | null;
}

export async function saveAffirmation(supabase: SupabaseServerClient, userId: string, affirmationId: string) {
  const { error } = await supabase
    .from("user_affirmations")
    .upsert(
      { user_id: userId, affirmation_id: affirmationId },
      { onConflict: "user_id,affirmation_id", ignoreDuplicates: true },
    );
  if (error) throw new Error(`Failed to save affirmation: ${error.message}`);
}

export async function unsaveAffirmation(supabase: SupabaseServerClient, userId: string, affirmationId: string) {
  const { error } = await supabase
    .from("user_affirmations")
    .delete()
    .eq("user_id", userId)
    .eq("affirmation_id", affirmationId);
  if (error) throw new Error(`Failed to remove affirmation: ${error.message}`);
}

export const MAX_OWN_AFFIRMATIONS = 100;

export async function addOwnAffirmation(supabase: SupabaseServerClient, userId: string, body: string) {
  const { count, error: countError } = await supabase
    .from("user_affirmations")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .not("body", "is", null);
  if (countError) throw new Error(`Failed to save affirmation: ${countError.message}`);
  if ((count ?? 0) >= MAX_OWN_AFFIRMATIONS) return false;
  const { error } = await supabase.from("user_affirmations").insert({ user_id: userId, body });
  if (error) throw new Error(`Failed to save affirmation: ${error.message}`);
  return true;
}

export async function deleteUserAffirmation(supabase: SupabaseServerClient, userId: string, id: string) {
  const { error } = await supabase.from("user_affirmations").delete().eq("user_id", userId).eq("id", id);
  if (error) throw new Error(`Failed to delete affirmation: ${error.message}`);
}

/** Saved articles, therapies and podcasts that are still published. */
export async function listSavedDiscovery(supabase: SupabaseServerClient, userId: string) {
  const [articleIds, therapyIds, podcastIds] = await Promise.all([
    savedIds(supabase, userId, "article"),
    savedIds(supabase, userId, "therapy"),
    savedIds(supabase, userId, "podcast"),
  ]);
  const none = Promise.resolve({ data: [], error: null });
  const [articles, therapies, podcasts] = await Promise.all([
    articleIds.size
      ? supabase
          .from("articles")
          .select("id, slug, title, summary")
          .eq("status", "published")
          .in("id", [...articleIds])
      : none,
    therapyIds.size
      ? supabase
          .from("natural_therapies")
          .select("id, slug, name, summary")
          .eq("status", "published")
          .in("id", [...therapyIds])
      : none,
    podcastIds.size
      ? supabase
          .from("podcasts")
          .select("id, title, publisher")
          .eq("status", "published")
          .in("id", [...podcastIds])
      : none,
  ]);
  for (const r of [articles, therapies, podcasts]) {
    if (r.error) throw new Error(`Failed to load saved items: ${r.error.message}`);
  }
  return {
    articles: (articles.data ?? []) as { id: string; slug: string; title: string; summary: string }[],
    therapies: (therapies.data ?? []) as { id: string; slug: string; name: string; summary: string }[],
    podcasts: (podcasts.data ?? []) as { id: string; title: string; publisher: string | null }[],
  };
}
