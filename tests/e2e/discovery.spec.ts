import { expect, test, type Page } from "@playwright/test";
import { admin, createMember, signIn } from "./helpers";

// Content is created here (published, reviewed, referenced) so the tests don't
// depend on seed data. Both browser projects share it, so creation is idempotent.

const ARTICLE = "e2e-d-breathing";
const THERAPY = "e2e-d-reflexology";
const SOURCE = "E2E discovery source";
const PODCAST_ID = "e2e-d-1";
const AFFIRMATION = "E2E: I meet myself with kindness.";

async function ensureArticle() {
  const { data: existing } = await admin.from("articles").select("id, status").eq("slug", ARTICLE).maybeSingle();
  let id = existing?.id;
  if (!id) {
    const { data, error } = await admin
      .from("articles")
      .upsert(
        {
          slug: ARTICLE,
          title: "E2E slow breathing for stress",
          summary: "How slower breathing can help you settle.",
          body: "Breathing slowly can help.\n\n## Try this\n\n- Breathe in for four\n- Breathe out for six",
          topic: "stress",
          evidence_level: "moderate",
          author_name: "E2E editor",
        },
        { onConflict: "slug" },
      )
      .select("id")
      .single();
    if (error) throw error;
    id = data.id;
  }
  await admin
    .from("content_references")
    .upsert(
      { article_id: id, position: 0, citation: "E2E guideline on breathing", url: "https://example.org/breathing" },
      { onConflict: "article_id,position" },
    );
  if (existing?.status !== "published") {
    const { error } = await admin
      .from("articles")
      .update({
        status: "published",
        published_at: new Date().toISOString(),
        reviewed_by: "Dr E2E Reviewer",
        reviewed_at: "2026-12-01",
      })
      .eq("id", id);
    if (error) throw error;
  }
}

async function ensureTherapy() {
  const { data: existing } = await admin
    .from("natural_therapies")
    .select("id, status")
    .eq("slug", THERAPY)
    .maybeSingle();
  let id = existing?.id;
  if (!id) {
    const { data, error } = await admin
      .from("natural_therapies")
      .upsert(
        {
          slug: THERAPY,
          name: "E2E reflexology",
          summary: "Pressure applied to the feet.",
          overview: "A practitioner presses points on the feet.",
          evidence_level: "insufficient",
          evidence_summary: "There isn’t good evidence that it treats any condition.",
          safety: "- Avoid if you have foot injuries.\n- It should not replace medical care.",
          practitioner_advice: "Choose an accredited practitioner.",
        },
        { onConflict: "slug" },
      )
      .select("id")
      .single();
    if (error) throw error;
    id = data.id;
  }
  await admin
    .from("content_references")
    .upsert({ therapy_id: id, position: 0, citation: "E2E review" }, { onConflict: "therapy_id,position" });
  if (existing?.status !== "published") {
    const { error } = await admin
      .from("natural_therapies")
      .update({
        status: "published",
        published_at: new Date().toISOString(),
        reviewed_by: "Dr E2E Reviewer",
        reviewed_at: "2026-12-01",
      })
      .eq("id", id);
    if (error) throw error;
  }
}

async function ensureNews() {
  const { data: source, error } = await admin
    .from("news_sources")
    .upsert(
      { name: SOURCE, kind: "rss", category: "research", feed_url: "https://example.org/e2e-feed", enabled: true },
      { onConflict: "name" },
    )
    .select("id")
    .single();
  if (error) throw error;
  const now = Date.now();
  type Item = {
    guid: string;
    title: string;
    url: string;
    kind: string;
    study_type: string;
    status: "published" | "draft";
    summary?: string;
    journal?: string;
  };
  const items: Item[] = [
    {
      guid: "e2e-1",
      title: "E2E preprint on sleep and mood",
      url: "https://example.org/e2e-1",
      kind: "research",
      study_type: "preprint",
      status: "published",
      summary: "Early findings.",
    },
    {
      guid: "e2e-2",
      title: "E2E meta-analysis of yoga",
      url: "https://example.org/e2e-2",
      kind: "research",
      study_type: "meta-analysis",
      status: "published",
      journal: "E2E Journal",
    },
    {
      guid: "e2e-3",
      title: "E2E unreviewed draft item",
      url: "https://example.org/e2e-3",
      kind: "research",
      study_type: "other",
      status: "draft",
    },
  ];
  const { error: itemsError } = await admin.from("news_items").upsert(
    items.map((item, i) => ({
      ...item,
      source_id: source.id,
      published_at: new Date(now - i * 3_600_000).toISOString(),
    })),
    { onConflict: "source_id,guid", defaultToNull: false },
  );
  if (itemsError) throw itemsError;
}

async function ensurePodcasts() {
  const { data, error } = await admin
    .from("podcasts")
    .upsert(
      [
        {
          provider: "apple",
          external_id: PODCAST_ID,
          title: "E2E Calm Conversations",
          publisher: "E2E Publisher",
          external_url: "https://podcasts.apple.com/gb/podcast/e2e/id1",
          editor_note: "Gentle and practical.",
          status: "published",
          published_at: new Date().toISOString(),
        },
      ],
      { onConflict: "provider,external_id" },
    )
    .select("id")
    .single();
  if (error) throw error;
  await admin.from("podcast_episodes").upsert(
    {
      podcast_id: data.id,
      external_id: "e2e-ep-1",
      title: "E2E episode: resting well",
      external_url: "https://podcasts.apple.com/gb/podcast/e2e/id1?i=1",
      published_at: "2026-11-30T08:00:00Z",
      duration_seconds: 1800,
    },
    { onConflict: "podcast_id,external_id" },
  );
  return data.id;
}

async function ensureAffirmation() {
  const { data } = await admin.from("affirmations").select("id").eq("body", AFFIRMATION).maybeSingle();
  if (data) return data.id;
  const { data: created, error } = await admin
    .from("affirmations")
    .insert({
      body: AFFIRMATION,
      category: "self-compassion",
      status: "published",
      published_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  if (error) throw error;
  return created.id;
}

let podcastId = "";
let affirmationId = "";
test.beforeAll(async () => {
  await ensureArticle();
  await ensureTherapy();
  await ensureNews();
  podcastId = await ensurePodcasts();
  affirmationId = await ensureAffirmation();
});

async function member(page: Page) {
  const m = await createMember();
  await signIn(page, m.email);
  return m;
}

test("the library shows reviewed, referenced articles and can be searched and saved", async ({ page }) => {
  const m = await member(page);
  await page.goto("/explore/library");
  await page.getByLabel("Search the library").fill("slower breathing");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL(/q=slower\+breathing/);
  await expect(page.getByRole("link", { name: "E2E slow breathing for stress" })).toBeVisible();

  await page.getByRole("navigation", { name: "Filter by topic" }).getByRole("link", { name: "Sleep" }).click();
  await expect(page.getByText("Nothing matches that yet")).toBeVisible();

  await page.goto("/explore/library/e2e-d-breathing");
  await expect(page.getByRole("heading", { name: "E2E slow breathing for stress", level: 1 })).toBeVisible();
  await expect(page.getByText("Moderate evidence")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Try this" })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "Breathe out for six" })).toBeVisible();
  const reference = page.getByRole("link", { name: /E2E guideline on breathing/ });
  await expect(reference).toHaveAttribute("href", "https://example.org/breathing");
  await expect(reference).toHaveAttribute("rel", "noopener noreferrer");
  await expect(page.getByText("Reviewed by Dr E2E Reviewer on 1 December 2026.")).toBeVisible();
  await expect(page.getByText(/not medical advice/)).toBeVisible();

  await page.getByRole("button", { name: 'Save "E2E slow breathing for stress"' }).click();
  await expect(page.getByRole("button", { name: 'Remove "E2E slow breathing for stress" from saved' })).toBeVisible();
  // The button updates optimistically; wait until the save has reached the database.
  await expect
    .poll(async () => {
      const { count } = await admin
        .from("favourites")
        .select("id", { count: "exact", head: true })
        .eq("user_id", m.id)
        .eq("content_type", "article");
      return count;
    })
    .toBe(1);
  await page.goto("/journey/saved");
  const reading = page.getByRole("region", { name: "Reading & listening" });
  await expect(reading.getByRole("link", { name: "E2E slow breathing for stress" })).toBeVisible();
});

test("drafts and unknown pages are not shown", async ({ page }) => {
  await member(page);
  // Pages stream, so "not found" is shown in the page rather than as a 404 status.
  const notFound = page.getByRole("heading", { name: "This path doesn't lead anywhere" });
  await page.goto("/explore/library/no-such-article");
  await expect(notFound).toBeVisible();
  await page.goto("/explore/podcasts/not-a-uuid");
  await expect(notFound).toBeVisible();
  await page.goto("/explore/podcasts/00000000-0000-4000-8000-000000000000");
  await expect(notFound).toBeVisible();
});

test("a therapy page leads with evidence and safety", async ({ page }) => {
  await member(page);
  await page.goto("/explore/therapies?evidence=insufficient");
  await expect(page.getByText("There isn’t enough research to say")).toBeVisible();
  await page.getByRole("link", { name: "E2E reflexology" }).click();
  await expect(page.getByRole("heading", { name: "E2E reflexology", level: 1 })).toBeVisible();
  const evidence = page.getByRole("region", { name: /What the evidence says/ });
  await expect(evidence).toContainText("Insufficient evidence");
  await expect(evidence).toContainText("There isn’t good evidence that it treats any condition.");
  await expect(page.getByTestId("therapy-safety")).toContainText("Avoid if you have foot injuries.");
  await expect(page.getByRole("heading", { name: "Finding a practitioner" })).toBeVisible();
  await expect(page.getByRole("region", { name: "References" })).toContainText("E2E review");

  await page.goto("/explore/therapies?evidence=strong");
  await expect(page.getByRole("link", { name: "E2E reflexology" })).toHaveCount(0);
});

test("research and news are labelled, link out safely and hide drafts", async ({ page }) => {
  await member(page);
  await page.goto("/explore/news?kind=research");
  const preprint = page.getByRole("listitem").filter({ hasText: "E2E preprint on sleep and mood" });
  await expect(preprint).toContainText("Preprint: not yet peer reviewed");
  await expect(preprint).toContainText("Not yet checked by other scientists.");
  await expect(preprint).toContainText(SOURCE);
  const link = preprint.getByRole("link", { name: /E2E preprint on sleep and mood/ });
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", "noopener noreferrer nofollow");
  const meta = page.getByRole("listitem").filter({ hasText: "E2E meta-analysis of yoga" });
  await expect(meta).toContainText("Meta-analysis");
  await expect(meta).toContainText("E2E Journal");
  await expect(page.getByText("E2E unreviewed draft item")).toHaveCount(0);

  await page.getByRole("navigation", { name: "Filter news" }).getByRole("link", { name: "News" }).click();
  await expect(page).toHaveURL(/kind=news/);
  await expect(page.getByText("E2E preprint on sleep and mood")).toHaveCount(0);
});

test("podcasts show episodes with links out, and only editors can manage them", async ({ page }) => {
  const m = await member(page);
  await page.goto("/explore/podcasts");
  await expect(page.getByRole("link", { name: "Manage podcasts" })).toHaveCount(0);
  await page.getByRole("link", { name: "E2E Calm Conversations" }).click();
  await expect(page).toHaveURL(new RegExp(`/explore/podcasts/${podcastId}$`));
  await expect(page.getByRole("blockquote")).toContainText("Gentle and practical.");
  await expect(page.getByRole("link", { name: /Listen on Apple Podcasts/ })).toHaveAttribute(
    "href",
    "https://podcasts.apple.com/gb/podcast/e2e/id1",
  );
  const episode = page.getByRole("listitem").filter({ hasText: "E2E episode: resting well" });
  await expect(episode).toContainText("30 November 2026 · 30 min");

  await page.goto("/explore/podcasts/manage");
  await expect(page.getByRole("heading", { name: "This path doesn't lead anywhere" })).toBeVisible();

  // Make this member an editor.
  await admin.from("user_roles").insert({ user_id: m.id, role: "editor" });
  const { data: draft } = await admin
    .from("podcasts")
    .insert({
      provider: "apple",
      external_id: `e2e-draft-${m.id.slice(0, 8)}`,
      title: `E2E draft show ${m.id.slice(0, 8)}`,
      external_url: "https://podcasts.apple.com/gb/podcast/draft/id2",
    })
    .select("id")
    .single();
  await page.goto("/explore/podcasts");
  await page.getByRole("link", { name: "Manage podcasts" }).click();
  const row = page.getByRole("listitem").filter({ hasText: `E2E draft show ${m.id.slice(0, 8)}` });
  await expect(row).toContainText("Draft");
  await expect(page.getByLabel("Search podcast directories")).toBeVisible();
  await row.getByRole("button", { name: /^Remove/ }).click();
  await expect(row).toHaveCount(0);
  const { data: gone } = await admin.from("podcasts").select("id").eq("id", draft!.id);
  expect(gone).toEqual([]);
});

test("affirmations can be kept, written, turned into cards and exported", async ({ page }) => {
  const m = await member(page);
  await page.goto("/explore/affirmations?category=self-compassion");
  const card = page.getByRole("listitem").filter({ hasText: AFFIRMATION }).last();
  await card.getByRole("button", { name: "Keep" }).click();
  const mine = page.getByRole("region", { name: "My affirmations" });
  await expect(mine.getByText(AFFIRMATION)).toBeVisible();

  await page.getByLabel("Write your own").fill("E2E: I am allowed to rest.");
  await page.getByRole("button", { name: "Add to my affirmations" }).click();
  await expect(mine.getByText("E2E: I am allowed to rest.")).toBeVisible();
  await expect(mine.getByText("Written by you")).toBeVisible();

  // The card dialog previews a real PNG.
  await mine
    .getByRole("listitem")
    .filter({ hasText: "E2E: I am allowed to rest." })
    .getByRole("button", { name: "Card" })
    .click();
  const dialog = page.getByRole("dialog", { name: "Make a card" });
  await dialog.getByText("Night", { exact: true }).click();
  await dialog.getByText("Tall (stories)", { exact: true }).click();
  const preview = dialog.getByRole("img", { name: /Card preview/ });
  await expect(preview).toHaveAttribute("src", /theme=night&format=story/);
  await expect.poll(() => preview.evaluate((img: HTMLImageElement) => img.complete && img.naturalHeight)).toBe(1920);
  await expect(dialog.getByRole("button", { name: "Download image" })).toBeVisible();
  await page.keyboard.press("Escape");

  const { data: own } = await admin.from("user_affirmations").select("id").eq("user_id", m.id).not("body", "is", null);
  const ownId = own![0].id;
  const png = await page.request.get(`/api/affirmations/card?source=own&id=${ownId}&theme=sage&format=square`);
  expect(png.status()).toBe(200);
  expect(png.headers()["content-type"]).toBe("image/png");
  expect((await png.body()).subarray(1, 4).toString()).toBe("PNG");
  const editorial = await page.request.get(`/api/affirmations/card?source=editorial&id=${affirmationId}`);
  expect(editorial.status()).toBe(200);
  // Text can't be injected, and ids that aren't yours or aren't published are refused.
  expect((await page.request.get("/api/affirmations/card?source=own&id=hello")).status()).toBe(400);
  expect((await page.request.get(`/api/affirmations/card?source=editorial&id=${ownId}`)).status()).toBe(404);

  const exported = await (await page.request.get("/api/account/export")).json();
  expect(exported.version).toBe(6);
  expect(exported.affirmations).toHaveLength(2);

  await mine.getByRole("button", { name: "Delete “E2E: I am allowed to rest.”" }).click();
  await expect(mine.getByText("E2E: I am allowed to rest.")).toHaveCount(0);
});

test("cards of one member's own words can't be made by another", async ({ page, browser }) => {
  const owner = await createMember();
  const { data, error } = await admin
    .from("user_affirmations")
    .insert({ user_id: owner.id, body: "E2E private words" })
    .select("id")
    .single();
  if (error) throw error;
  await member(page);
  expect((await page.request.get(`/api/affirmations/card?source=own&id=${data.id}`)).status()).toBe(404);

  const anonymous = await browser.newContext();
  expect((await anonymous.request.get(`/api/affirmations/card?source=own&id=${data.id}`)).status()).toBe(401);
  await anonymous.close();
});

test("the ingest job refuses requests without the cron secret", async ({ request }) => {
  expect((await request.get("/api/cron/ingest")).status()).toBe(401);
  const wrong = await request.get("/api/cron/ingest", { headers: { authorization: "Bearer not-the-secret" } });
  expect(wrong.status()).toBe(401);
});

test("Explore links to the discover areas", async ({ page }) => {
  await member(page);
  await page.goto("/explore");
  await expect(page.getByText("Coming soon")).toHaveCount(0);
  await page
    .getByRole("region", { name: "Learn & discover" })
    .getByRole("link", { name: /^Natural therapies/ })
    .click();
  await expect(page.getByRole("heading", { name: "Natural therapies", level: 1 })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Discover" })).toBeVisible();
});
