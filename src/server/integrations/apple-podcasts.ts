import { IntegrationError } from "./fetcher";
import { pastDate, plainText, safeUrl, withoutTracking } from "./text";
import type { PodcastEpisode, PodcastShow } from "./podcast-types";

// Apple's iTunes Search API: public, no key. Metadata and links only.
const BASE = "https://itunes.apple.com";

export const appleSearchUrl = (term: string, limit = 15) =>
  `${BASE}/search?${new URLSearchParams({ media: "podcast", entity: "podcast", term, country: "GB", limit: String(limit) })}`;

export const appleEpisodesUrl = (id: string, limit = 20) =>
  `${BASE}/lookup?${new URLSearchParams({ id, entity: "podcastEpisode", country: "GB", limit: String(limit) })}`;

type AppleRecord = Record<string, unknown>;

function results(json: unknown): AppleRecord[] {
  const r = (json as { results?: AppleRecord[] })?.results;
  if (!Array.isArray(r)) throw new IntegrationError("Unexpected Apple Podcasts response", "parse");
  return r;
}

export function parseAppleSearch(json: unknown): PodcastShow[] {
  return results(json).flatMap((r) => {
    if (r.kind !== "podcast" || r.collectionId == null) return [];
    const externalUrl = safeUrl(r.collectionViewUrl, { httpsOnly: true });
    const title = plainText(r.collectionName, 300);
    if (!externalUrl || !title) return [];
    return [
      {
        provider: "apple" as const,
        externalId: String(r.collectionId),
        title,
        publisher: plainText(r.artistName, 300) || null,
        description: null,
        artworkUrl: safeUrl(r.artworkUrl600 ?? r.artworkUrl100, { httpsOnly: true }),
        externalUrl: withoutTracking(externalUrl),
        genre: plainText(r.primaryGenreName, 80) || null,
        episodeCount: typeof r.trackCount === "number" ? r.trackCount : null,
        explicit: r.collectionExplicitness === "explicit",
      },
    ];
  });
}

export function parseAppleEpisodes(json: unknown, now: Date): PodcastEpisode[] {
  return results(json).flatMap((r) => {
    if (r.wrapperType !== "podcastEpisode" || r.trackId == null) return [];
    const externalUrl = safeUrl(r.trackViewUrl, { httpsOnly: true });
    const title = plainText(r.trackName, 300);
    if (!externalUrl || !title) return [];
    return [
      {
        externalId: String(r.trackId),
        title,
        summary: plainText(r.description ?? r.shortDescription, 600) || null,
        publishedAt: pastDate(r.releaseDate, now),
        durationSeconds:
          typeof r.trackTimeMillis === "number" ? Math.min(86_400, Math.round(r.trackTimeMillis / 1000)) : null,
        externalUrl: withoutTracking(externalUrl),
      },
    ];
  });
}
