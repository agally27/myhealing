/** Helpers that turn third-party HTML and metadata into safe plain text. */

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  hellip: "…",
  pound: "£",
  euro: "€",
};

export function decodeEntities(text: string) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
    if (entity[0] === "#") {
      const code = entity[1].toLowerCase() === "x" ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
    }
    return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
  });
}

/** Strip tags, decode entities and collapse whitespace. Never returns HTML. */
export function plainText(input: unknown, max?: number): string {
  if (typeof input !== "string" && typeof input !== "number") return "";
  let text = String(input)
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>|<\/(p|div|li|h\d)>/gi, " ")
    .replace(/<[^>]*>/g, " ");
  // Decode twice: some feeds double-escape (&amp;#160;).
  text = decodeEntities(decodeEntities(text))
    .replace(/<[^>]*>/g, " ")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f​-‍⁠﻿]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return max ? truncate(text, max) : text;
}

export function truncate(text: string, max: number) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:.–-]+$/, "")}…`;
}

/** A web link we are willing to show: http(s) only, no credentials. */
export function safeUrl(input: unknown, { httpsOnly = false } = {}): string | null {
  if (typeof input !== "string") return null;
  try {
    const url = new URL(input.trim());
    if (url.protocol !== "https:" && (httpsOnly || url.protocol !== "http:")) return null;
    if (url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** Drop tracking-only query parameters (Apple adds ?uo=4). */
export function withoutTracking(url: string) {
  const parsed = new URL(url);
  for (const key of [...parsed.searchParams.keys()]) {
    if (key === "uo" || key.startsWith("utm_")) parsed.searchParams.delete(key);
  }
  return parsed.toString();
}

/** A date we can store: parsed, and never in the future. */
export function pastDate(input: unknown, now: Date): Date | null {
  if (typeof input !== "string" && typeof input !== "number") return null;
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return null;
  return date > now ? now : date;
}
