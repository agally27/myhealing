/**
 * Small, safe HTTP layer for third-party integrations. The fetcher is injected
 * so ingest jobs can be tested against recorded responses.
 */
export type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

export class IntegrationError extends Error {
  constructor(
    message: string,
    readonly code: "network" | "http" | "too_large" | "parse" | "unconfigured" | "invalid_url",
  ) {
    super(message);
  }
}

const USER_AGENT = "myhealing-ingest/1.0";

type FetchOptions = { timeoutMs?: number; maxBytes?: number; accept?: string; init?: RequestInit };

/** GET a public https URL as text, with a timeout and a size cap. */
export async function fetchText(fetcher: Fetcher, url: string, options: FetchOptions = {}) {
  const { timeoutMs = 15_000, maxBytes = 3_000_000, accept = "*/*", init } = options;
  if (!/^https:\/\//.test(url)) throw new IntegrationError(`Only https URLs can be fetched: ${url}`, "invalid_url");
  let response: Response;
  try {
    response = await fetcher(url, {
      ...init,
      redirect: "follow",
      signal: AbortSignal.timeout(timeoutMs),
      headers: { "user-agent": USER_AGENT, accept, ...(init?.headers as Record<string, string>) },
    });
  } catch (err) {
    throw new IntegrationError(`Could not reach ${new URL(url).host}: ${(err as Error).message}`, "network");
  }
  if (!response.ok) throw new IntegrationError(`${new URL(url).host} answered ${response.status}`, "http");
  const declared = Number(response.headers.get("content-length") ?? 0);
  if (declared > maxBytes) throw new IntegrationError(`Response from ${new URL(url).host} is too large`, "too_large");
  const text = await response.text();
  if (text.length > maxBytes)
    throw new IntegrationError(`Response from ${new URL(url).host} is too large`, "too_large");
  return text;
}

export async function fetchJson<T = unknown>(fetcher: Fetcher, url: string, options: FetchOptions = {}): Promise<T> {
  const text = await fetchText(fetcher, url, { accept: "application/json", ...options });
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new IntegrationError(`Invalid JSON from ${new URL(url).host}`, "parse");
  }
}
