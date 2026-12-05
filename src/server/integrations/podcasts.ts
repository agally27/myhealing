import { appleEpisodesUrl, appleSearchUrl, parseAppleEpisodes, parseAppleSearch } from "./apple-podcasts";
import { fetchJson, IntegrationError, type Fetcher } from "./fetcher";
import type { PodcastEpisode, PodcastProvider, PodcastShow } from "./podcast-types";
import {
  parseSpotifyEpisodes,
  parseSpotifyShows,
  spotifyCredentials,
  spotifyEpisodesUrl,
  spotifyGet,
  spotifySearchUrl,
} from "./spotify";

export type ProviderResult =
  { status: "ok"; shows: PodcastShow[] } | { status: "unconfigured" } | { status: "error"; message: string };

const failed = (err: unknown): ProviderResult => ({
  status: "error",
  message: err instanceof IntegrationError ? err.message : "Search failed",
});

/** Search Apple Podcasts (always) and Spotify (when configured). */
export async function searchPodcasts(term: string, fetcher: Fetcher) {
  const [apple, spotify] = await Promise.all([
    fetchJson(fetcher, appleSearchUrl(term))
      .then((json): ProviderResult => ({ status: "ok", shows: parseAppleSearch(json) }))
      .catch(failed),
    spotifyCredentials()
      ? spotifyGet(fetcher, spotifySearchUrl(term))
          .then((json): ProviderResult => ({ status: "ok", shows: parseSpotifyShows(json) }))
          .catch(failed)
      : Promise.resolve<ProviderResult>({ status: "unconfigured" }),
  ]);
  return { apple, spotify };
}

/** Look up one show's details by id (used when an editor adds it). */
export async function lookupShow(provider: PodcastProvider, externalId: string, fetcher: Fetcher) {
  if (provider === "apple") {
    const json = await fetchJson(
      fetcher,
      `https://itunes.apple.com/lookup?${new URLSearchParams({ id: externalId, country: "GB" })}`,
    );
    return parseAppleSearch(json)[0] ?? null;
  }
  if (!/^[A-Za-z0-9]{1,64}$/.test(externalId)) return null;
  const json = await spotifyGet(fetcher, `https://api.spotify.com/v1/shows/${externalId}?market=GB`);
  return parseSpotifyShows({ shows: { items: [json] } })[0] ?? null;
}

export async function latestEpisodes(
  podcast: { provider: PodcastProvider; external_id: string },
  fetcher: Fetcher,
  now: Date,
): Promise<PodcastEpisode[]> {
  if (podcast.provider === "apple") {
    return parseAppleEpisodes(await fetchJson(fetcher, appleEpisodesUrl(podcast.external_id)), now);
  }
  if (!spotifyCredentials()) throw new IntegrationError("Spotify is not configured", "unconfigured");
  return parseSpotifyEpisodes(await spotifyGet(fetcher, spotifyEpisodesUrl(podcast.external_id)), now);
}
