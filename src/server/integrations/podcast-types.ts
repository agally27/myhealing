export type PodcastProvider = "apple" | "spotify";

export type PodcastShow = {
  provider: PodcastProvider;
  externalId: string;
  title: string;
  publisher: string | null;
  description: string | null;
  artworkUrl: string | null;
  externalUrl: string;
  genre: string | null;
  episodeCount: number | null;
  explicit: boolean;
};

export type PodcastEpisode = {
  externalId: string;
  title: string;
  summary: string | null;
  publishedAt: Date | null;
  durationSeconds: number | null;
  externalUrl: string;
};
