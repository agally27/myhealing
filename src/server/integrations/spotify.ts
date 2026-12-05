import { fetchJson, IntegrationError, type Fetcher } from "./fetcher";
import { pastDate, plainText, safeUrl } from "./text";
import type { PodcastEpisode, PodcastShow } from "./podcast-types";

// Spotify Web API with the client-credentials flow (no user data). Optional:
// without SPOTIFY_CLIENT_ID / SPOTIFY_CLIENT_SECRET only Apple search is used.
const TOKEN_URL = "https://accounts.spotify.com/api/token";
const API = "https://api.spotify.com/v1";

export function spotifyCredentials(env: Record<string, string | undefined> = process.env) {
  const id = env.SPOTIFY_CLIENT_ID?.trim();
  const secret = env.SPOTIFY_CLIENT_SECRET?.trim();
  return id && secret ? { id, secret } : null;
}

let cachedToken: { value: string; expiresAt: number } | null = null;

export async function spotifyToken(fetcher: Fetcher, credentials = spotifyCredentials()) {
  if (!credentials) throw new IntegrationError("Spotify is not configured", "unconfigured");
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.value;
  const json = await fetchJson<{ access_token?: string; expires_in?: number }>(fetcher, TOKEN_URL, {
    init: {
      method: "POST",
      headers: {
        authorization: `Basic ${Buffer.from(`${credentials.id}:${credentials.secret}`).toString("base64")}`,
        "content-type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
    },
  });
  if (!json.access_token) throw new IntegrationError("Spotify did not return a token", "parse");
  cachedToken = { value: json.access_token, expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000 };
  return cachedToken.value;
}

/** For tests. */
export function resetSpotifyToken() {
  cachedToken = null;
}

export const spotifySearchUrl = (term: string, limit = 15) =>
  `${API}/search?${new URLSearchParams({ type: "show", market: "GB", q: term, limit: String(limit) })}`;

export const spotifyEpisodesUrl = (showId: string, limit = 20) =>
  `${API}/shows/${encodeURIComponent(showId)}/episodes?${new URLSearchParams({ market: "GB", limit: String(limit) })}`;

type SpotifyImage = { url?: string; width?: number | null };
type SpotifyShow = {
  id?: string;
  name?: string;
  publisher?: string;
  description?: string;
  images?: SpotifyImage[];
  external_urls?: { spotify?: string };
  total_episodes?: number;
  explicit?: boolean;
};
type SpotifyEpisode = {
  id?: string;
  name?: string;
  description?: string;
  release_date?: string;
  duration_ms?: number;
  external_urls?: { spotify?: string };
};

const largestImage = (images: SpotifyImage[] = []) =>
  [...images].sort((a, b) => (b.width ?? 0) - (a.width ?? 0))[0]?.url;

export function parseSpotifyShows(json: unknown): PodcastShow[] {
  const items = (json as { shows?: { items?: (SpotifyShow | null)[] } })?.shows?.items;
  if (!Array.isArray(items)) throw new IntegrationError("Unexpected Spotify response", "parse");
  return items.flatMap((s) => {
    if (!s?.id) return [];
    const externalUrl = safeUrl(s.external_urls?.spotify, { httpsOnly: true });
    const title = plainText(s.name, 300);
    if (!externalUrl || !title) return [];
    return [
      {
        provider: "spotify" as const,
        externalId: s.id,
        title,
        publisher: plainText(s.publisher, 300) || null,
        description: plainText(s.description, 2000) || null,
        artworkUrl: safeUrl(largestImage(s.images), { httpsOnly: true }),
        externalUrl,
        genre: null,
        episodeCount: typeof s.total_episodes === "number" ? s.total_episodes : null,
        explicit: s.explicit === true,
      },
    ];
  });
}

export function parseSpotifyEpisodes(json: unknown, now: Date): PodcastEpisode[] {
  const items = (json as { items?: (SpotifyEpisode | null)[] })?.items;
  if (!Array.isArray(items)) throw new IntegrationError("Unexpected Spotify response", "parse");
  return items.flatMap((e) => {
    if (!e?.id) return [];
    const externalUrl = safeUrl(e.external_urls?.spotify, { httpsOnly: true });
    const title = plainText(e.name, 300);
    if (!externalUrl || !title) return [];
    return [
      {
        externalId: e.id,
        title,
        summary: plainText(e.description, 600) || null,
        publishedAt: pastDate(e.release_date, now),
        durationSeconds: typeof e.duration_ms === "number" ? Math.min(86_400, Math.round(e.duration_ms / 1000)) : null,
        externalUrl,
      },
    ];
  });
}

export async function spotifyGet(fetcher: Fetcher, url: string) {
  const token = await spotifyToken(fetcher);
  return fetchJson(fetcher, url, { init: { headers: { authorization: `Bearer ${token}` } } });
}
