// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  appleEpisodesUrl,
  appleSearchUrl,
  parseAppleEpisodes,
  parseAppleSearch,
} from "@/server/integrations/apple-podcasts";
import { europePmcUrl, parseEuropePmc, studyTypeOf } from "@/server/integrations/europepmc";
import { parseFeed } from "@/server/integrations/feeds";
import { fetchText, IntegrationError, type Fetcher } from "@/server/integrations/fetcher";
import { parseSpotifyEpisodes, parseSpotifyShows } from "@/server/integrations/spotify";
import { pastDate, plainText, safeUrl, truncate, withoutTracking } from "@/server/integrations/text";

const fixture = (name: string) => readFileSync(join(__dirname, "../fixtures/ingest", name), "utf8");
const json = (name: string) => JSON.parse(fixture(name)) as unknown;
const NOW = new Date("2026-12-05T09:00:00Z");

describe("text helpers", () => {
  it("strips HTML, scripts and entities", () => {
    expect(plainText('<p>Calm &amp; <b>rest</b>&#160;now</p><script>alert("x")</script>')).toBe("Calm & rest now");
    expect(plainText("&lt;img src=x onerror=alert(1)&gt; hello")).toBe("hello");
    expect(plainText(undefined)).toBe("");
  });
  it("truncates on a word boundary", () => {
    expect(truncate("one two three four five", 16)).toBe("one two three…");
  });
  it("only accepts web links", () => {
    expect(safeUrl("javascript:alert(1)")).toBeNull();
    expect(safeUrl("http://example.org/a")).toBe("http://example.org/a");
    expect(safeUrl("http://example.org/a", { httpsOnly: true })).toBeNull();
    expect(safeUrl("https://user:pw@example.org")).toBeNull();
    expect(withoutTracking("https://podcasts.apple.com/gb/podcast/x/id1?uo=4&utm_source=a&i=2")).toBe(
      "https://podcasts.apple.com/gb/podcast/x/id1?i=2",
    );
  });
  it("never stores a date in the future", () => {
    expect(pastDate("2027-02-01", NOW)).toEqual(NOW);
    expect(pastDate("not a date", NOW)).toBeNull();
  });
});

describe("RSS and Atom feeds (recorded)", () => {
  it("parses NIHR Evidence (RSS with CDATA and HTML)", () => {
    const items = parseFeed(fixture("nihr-evidence.rss.xml"), NOW);
    expect(items).toHaveLength(6);
    const first = items[0];
    expect(first.title).toBe("Cardiovascular disease: new ways to detect risk and improve outcomes");
    expect(first.url).toBe(
      "https://evidence.nihr.ac.uk/collection/cardiovascular-disease-new-ways-to-detect-risk-and-improve-outcomes/",
    );
    expect(first.guid).toBe("https://evidence.nihr.ac.uk/?p=66159");
    expect(first.publishedAt.toISOString()).toBe("2025-07-22T09:26:45.000Z");
    for (const item of items) {
      expect(item.summary).not.toMatch(/<|&#|&nbsp;/);
      expect(item.summary!.length).toBeLessThanOrEqual(600);
    }
  });
  it("parses GOV.UK (Atom)", () => {
    const items = parseFeed(fixture("dhsc.atom.xml"), NOW);
    expect(items).toHaveLength(20);
    expect(items[0].title).toBe(
      "Official Statistics: Measures from the adult social care outcomes framework, England: 2025 to 2026",
    );
    expect(items[0].url).toBe(
      "https://www.gov.uk/government/statistics/announcements/measures-from-the-adult-social-care-outcomes-framework-england-2025-to-2026",
    );
    expect(items[0].publishedAt.toISOString()).toBe("2026-12-04T16:52:24.000Z");
  });
  it("parses ScienceDaily (RSS with US time zones) and caps the count", () => {
    const items = parseFeed(fixture("sciencedaily.rss.xml"), NOW, 50);
    expect(items).toHaveLength(50);
    expect(items[0].title).toBe("Scientists uncover a hidden link between breathing, brainwaves, and memory");
    expect(items[0].publishedAt.toISOString()).toBe("2026-12-04T16:48:15.000Z");
    expect(new Set(items.map((i) => i.guid)).size).toBe(50);
  });
  it("drops unsafe links and rejects non-feeds", () => {
    const xml = `<rss><channel>
      <item><title>Bad</title><link>javascript:alert(1)</link></item>
      <item><title>Good</title><link>https://example.org/good</link></item>
    </channel></rss>`;
    expect(parseFeed(xml, NOW).map((i) => i.title)).toEqual(["Good"]);
    expect(parseFeed(xml, NOW)[0].publishedAt).toEqual(NOW);
    expect(() => parseFeed("<html><body>nope</body></html>", NOW)).toThrow(IntegrationError);
  });
  it("does not expand entities declared in a DOCTYPE", () => {
    const xml = `<?xml version="1.0"?><!DOCTYPE r [<!ENTITY x "EXPANDED">]>
      <rss><channel><item><title>A &x; B</title><link>https://example.org/x</link></item></channel></rss>`;
    let titles: string[] = [];
    try {
      titles = parseFeed(xml, NOW).map((i) => i.title);
    } catch (err) {
      expect(err).toBeInstanceOf(IntegrationError);
    }
    expect(titles.join()).not.toContain("EXPANDED");
  });
});

describe("Europe PMC (recorded)", () => {
  const items = parseEuropePmc(json("europepmc.json"), NOW);
  it("labels each study by its design", () => {
    expect(items).toHaveLength(8);
    expect(items.map((i) => i.studyType)).toEqual([
      "randomised-trial",
      "systematic-review",
      "randomised-trial",
      "systematic-review",
      "randomised-trial",
      "meta-analysis",
      "randomised-trial",
      "randomised-trial",
    ]);
  });
  it("links to Europe PMC with a stable id and plain-text abstract", () => {
    expect(items[0].guid).toBe("MED:43109139");
    expect(items[0].url).toBe("https://europepmc.org/article/MED/43109139");
    expect(items[0].journal).toBe("British journal of health psychology");
    expect(items[0].summary!.length).toBeLessThanOrEqual(600);
    expect(items.every((i) => !/<[a-z]/i.test(i.title))).toBe(true);
  });
  it("clamps print dates in the future to now", () => {
    expect(items[0].publishedAt).toEqual(NOW); // firstPublicationDate 2027-02-01
  });
  it("always labels preprints", () => {
    expect(studyTypeOf("PPR", ["Meta-Analysis"])).toBe("preprint");
    expect(studyTypeOf("MED", ["Journal Article"])).toBe("other");
    expect(studyTypeOf("MED", ["Observational Study"])).toBe("observational");
  });
  it("builds a search URL limited to recent publications", () => {
    const url = new URL(europePmcUrl("yoga AND sleep", 10, NOW));
    expect(url.searchParams.get("query")).toBe("(yoga AND sleep) AND FIRST_PDATE:[2026-10-06 TO 2026-12-05]");
    expect(url.searchParams.get("pageSize")).toBe("10");
    expect(url.searchParams.get("sort")).toBe("P_PDATE_D desc");
  });
});

describe("Apple Podcasts (recorded)", () => {
  it("parses search results with clean links", () => {
    const shows = parseAppleSearch(json("apple-search.json"));
    expect(shows.length).toBe(5);
    expect(shows[0]).toMatchObject({
      provider: "apple",
      externalId: "1493806566",
      title: "Mindfulness For Beginners",
      publisher: "Shaun Donaghy",
      externalUrl: "https://podcasts.apple.com/gb/podcast/mindfulness-for-beginners/id1493806566",
      genre: "Mental Health",
    });
    expect(shows[0].artworkUrl).toMatch(/^https:\/\/.*600x600/);
  });
  it("parses episodes and skips the show record", () => {
    const episodes = parseAppleEpisodes(json("apple-lookup.json"), NOW);
    expect(episodes).toHaveLength(5);
    expect(episodes[0]).toMatchObject({
      externalId: "1000672215251",
      title: "254 One thing you can do every day to transform your life",
      durationSeconds: 2020,
    });
    expect(episodes[0].externalUrl).not.toContain("uo=4");
    expect(episodes[0].publishedAt!.toISOString()).toBe("2024-10-08T12:06:18.000Z");
  });
  it("builds GB store URLs", () => {
    expect(appleSearchUrl("sleep")).toContain("country=GB");
    expect(appleEpisodesUrl("123")).toContain("entity=podcastEpisode");
  });
});

describe("Spotify (fixtures from the API reference)", () => {
  it("parses shows, skipping nulls and unsafe links", () => {
    const shows = parseSpotifyShows(json("spotify-search.json"));
    expect(shows).toHaveLength(1);
    expect(shows[0]).toMatchObject({
      provider: "spotify",
      title: "Example & Calm Show",
      description: "Weekly conversations about rest & recovery.",
      artworkUrl: "https://i.scdn.co/image/example-640",
      externalUrl: "https://open.spotify.com/show/4rOoJ6Egrf8K2IrywzwOMk",
    });
  });
  it("parses episodes", () => {
    const episodes = parseSpotifyEpisodes(json("spotify-episodes.json"), NOW);
    expect(episodes.map((e) => e.durationSeconds)).toEqual([1686, 900]);
  });
});

describe("fetchText", () => {
  const respond =
    (body: string, init: ResponseInit = {}): Fetcher =>
    async () =>
      new Response(body, init);
  it("refuses non-https URLs", async () => {
    await expect(fetchText(respond("x"), "http://example.org")).rejects.toMatchObject({ code: "invalid_url" });
  });
  it("reports HTTP errors and oversize bodies", async () => {
    await expect(fetchText(respond("x", { status: 500 }), "https://example.org")).rejects.toMatchObject({
      code: "http",
    });
    await expect(fetchText(respond("x".repeat(20)), "https://example.org", { maxBytes: 10 })).rejects.toMatchObject({
      code: "too_large",
    });
  });
  it("reports network failures", async () => {
    const broken: Fetcher = async () => {
      throw new TypeError("fetch failed");
    };
    await expect(fetchText(broken, "https://example.org/feed")).rejects.toMatchObject({ code: "network" });
  });
});
