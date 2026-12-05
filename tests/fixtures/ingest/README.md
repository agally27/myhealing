# Ingest fixtures

Responses used to test the Discovery ingest jobs without the network.

| File                    | Source                                                                   | Recorded   |
| ----------------------- | ------------------------------------------------------------------------ | ---------- |
| `apple-search.json`     | iTunes Search API, `media=podcast&term=mindfulness&country=GB&limit=5`   | 2026-12-05 |
| `apple-lookup.json`     | iTunes Lookup API, episodes of the first search result                   | 2026-12-05 |
| `europepmc.json`        | Europe PMC REST search (mind-body reviews and trials, newest first)      | 2026-12-05 |
| `nihr-evidence.rss.xml` | NIHR Evidence RSS feed (trimmed to the first 6 items to keep it small)   | 2026-12-05 |
| `dhsc.atom.xml`         | GOV.UK Atom feed for the Department of Health and Social Care            | 2026-12-05 |
| `sciencedaily.rss.xml`  | ScienceDaily Mind & Brain RSS feed                                       | 2026-12-05 |
| `spotify-*.json`        | **Hand-written** from the Spotify Web API reference (no credentials yet) | n/a        |

JSON responses were pretty-printed after recording (whitespace only). Re-record by fetching the same URLs (see `src/server/integrations/`). Third-party
text in these files belongs to its publishers and is used here only for testing.
