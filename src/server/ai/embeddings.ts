import "server-only";

/**
 * Embeddings via Voyage AI (optional). Only published editorial content and
 * the member's current message are embedded — never stored journal text.
 * Without VOYAGE_API_KEY, retrieval is skipped and nothing breaks.
 */
export const EMBEDDING_MODEL = "voyage-3.5";
export const EMBEDDING_DIMENSIONS = 1024;
const ENDPOINT = "https://api.voyageai.com/v1/embeddings";

export function embeddingsConfigured() {
  return Boolean(process.env.VOYAGE_API_KEY?.trim());
}

export async function embedTexts(texts: string[], inputType: "query" | "document"): Promise<number[][] | null> {
  const key = process.env.VOYAGE_API_KEY?.trim();
  if (!key || !texts.length) return null;
  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({
      input: texts,
      model: EMBEDDING_MODEL,
      input_type: inputType,
      output_dimension: EMBEDDING_DIMENSIONS,
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    console.error("[ai] embeddings request failed", response.status);
    return null;
  }
  const body = (await response.json()) as { data: { embedding: number[]; index: number }[] };
  return body.data.sort((a, b) => a.index - b.index).map((d) => d.embedding);
}

export async function embedQuery(text: string): Promise<number[] | null> {
  if (!embeddingsConfigured()) return null;
  try {
    const result = await embedTexts([text.slice(0, 2000)], "query");
    return result?.[0] ?? null;
  } catch (error) {
    console.error("[ai] embeddings unavailable", error instanceof Error ? error.message : error);
    return null;
  }
}
