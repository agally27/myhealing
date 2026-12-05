import { XMLParser } from "fast-xml-parser";
import { IntegrationError } from "./fetcher";
import { pastDate, plainText, safeUrl } from "./text";

export type FeedItem = {
  guid: string;
  title: string;
  summary: string | null;
  url: string;
  publishedAt: Date;
};

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  cdataPropName: false,
  trimValues: true,
  processEntities: true,
  htmlEntities: false,
  parseTagValue: false,
});

const list = <T>(value: T | T[] | undefined): T[] => (value == null ? [] : Array.isArray(value) ? value : [value]);

function text(node: unknown): string {
  if (node == null) return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (typeof node === "object" && "#text" in (node as Record<string, unknown>)) {
    return String((node as Record<string, unknown>)["#text"]);
  }
  return "";
}

type Node = Record<string, unknown>;

function atomLink(links: unknown): string | null {
  const all = list(links as Node | Node[]);
  const preferred =
    all.find((l) => !l["@_rel"] || l["@_rel"] === "alternate") ?? all.find((l) => typeof l["@_href"] === "string");
  return preferred ? safeUrl(preferred["@_href"]) : null;
}

/**
 * Parse an RSS 2.0 or Atom feed into items. Items without a usable title or
 * link are dropped; a missing date falls back to the time of fetching.
 */
export function parseFeed(xml: string, now: Date, limit = 50): FeedItem[] {
  let doc: Node;
  try {
    // Drop any DOCTYPE so declared entities can never be expanded (entity bombs).
    doc = parser.parse(xml.replace(/<!DOCTYPE[^>[]*(\[[\s\S]*?\])?\s*>/gi, "")) as Node;
  } catch (err) {
    throw new IntegrationError(`Feed is not valid XML: ${(err as Error).message}`, "parse");
  }
  const rss = doc.rss as Node | undefined;
  const feed = doc.feed as Node | undefined;
  const rdf = doc["rdf:RDF"] as Node | undefined;
  let items: FeedItem[];
  if (rss || rdf) {
    const channel = (rss?.channel ?? rdf) as Node;
    const raw = list((channel?.item ?? rdf?.item) as Node | Node[]);
    items = raw.flatMap((item) => {
      const url = safeUrl(text(item.link));
      const title = plainText(text(item.title), 300);
      if (!url || !title) return [];
      const guid = text(item.guid).trim() || url;
      const summary = plainText(text(item.description) || text(item["content:encoded"]), 600) || null;
      const date = pastDate(text(item.pubDate) || text(item["dc:date"]), now) ?? now;
      return [{ guid: guid.slice(0, 500), title, summary, url, publishedAt: date }];
    });
  } else if (feed) {
    items = list(feed.entry as Node | Node[]).flatMap((entry) => {
      const url = atomLink(entry.link);
      const title = plainText(text(entry.title), 300);
      if (!url || !title) return [];
      const guid = text(entry.id).trim() || url;
      const summary = plainText(text(entry.summary) || text(entry.content), 600) || null;
      const date = pastDate(text(entry.published) || text(entry.updated), now) ?? now;
      return [{ guid: guid.slice(0, 500), title, summary, url, publishedAt: date }];
    });
  } else {
    throw new IntegrationError("Not an RSS or Atom feed", "parse");
  }
  return items.slice(0, limit);
}
