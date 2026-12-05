import { IntegrationError } from "./fetcher";
import { pastDate, plainText, safeUrl } from "./text";

export type StudyType =
  "meta-analysis" | "systematic-review" | "randomised-trial" | "review" | "observational" | "preprint" | "other";

export type ResearchItem = {
  guid: string;
  title: string;
  summary: string | null;
  url: string;
  publishedAt: Date;
  studyType: StudyType;
  journal: string | null;
};

const API = "https://www.ebi.ac.uk/europepmc/webservices/rest/search";

/** Only recent publications: a sorted search over all dates takes ~30s, a 60-day window under 1s. */
export const EUROPE_PMC_WINDOW_DAYS = 60;

export function europePmcUrl(query: string, pageSize = 25, now = new Date()) {
  const from = new Date(now.getTime() - EUROPE_PMC_WINDOW_DAYS * 86_400_000).toISOString().slice(0, 10);
  const to = now.toISOString().slice(0, 10);
  const params = new URLSearchParams({
    query: `(${query}) AND FIRST_PDATE:[${from} TO ${to}]`,
    format: "json",
    resultType: "core",
    pageSize: String(pageSize),
    sort: "P_PDATE_D desc",
  });
  return `${API}?${params}`;
}

/** The strongest design a record declares. Preprints always say so first. */
export function studyTypeOf(source: string | undefined, pubTypes: string[]): StudyType {
  const types = pubTypes.map((t) => t.toLowerCase());
  const has = (...names: string[]) => names.some((n) => types.includes(n));
  if (source === "PPR" || has("preprint")) return "preprint";
  if (has("meta-analysis")) return "meta-analysis";
  if (has("systematic review")) return "systematic-review";
  if (has("randomized controlled trial", "randomised controlled trial")) return "randomised-trial";
  if (has("review", "review-article")) return "review";
  if (has("observational study", "cohort study", "case-control study", "comparative study")) return "observational";
  return "other";
}

type EpmcRecord = {
  id?: string;
  source?: string;
  title?: string;
  abstractText?: string;
  firstPublicationDate?: string;
  firstIndexDate?: string;
  pubTypeList?: { pubType?: string[] | string };
  journalInfo?: { journal?: { title?: string } };
  bookOrReportDetails?: { publisher?: string };
};

export function parseEuropePmc(json: unknown, now: Date): ResearchItem[] {
  const results = (json as { resultList?: { result?: EpmcRecord[] } })?.resultList?.result;
  if (!Array.isArray(results)) throw new IntegrationError("Unexpected Europe PMC response", "parse");
  return results.flatMap((r) => {
    if (!r.id || !r.source) return [];
    const title = plainText(r.title, 300);
    const url = safeUrl(`https://europepmc.org/article/${encodeURIComponent(r.source)}/${encodeURIComponent(r.id)}`);
    const publishedAt = pastDate(r.firstPublicationDate, now) ?? pastDate(r.firstIndexDate, now);
    if (!title || !url || !publishedAt) return [];
    const pubTypes = r.pubTypeList?.pubType;
    const studyType = studyTypeOf(r.source, Array.isArray(pubTypes) ? pubTypes : pubTypes ? [pubTypes] : []);
    const journal =
      studyType === "preprint"
        ? plainText(r.bookOrReportDetails?.publisher, 300) || null
        : plainText(r.journalInfo?.journal?.title, 300) || null;
    return [
      {
        guid: `${r.source}:${r.id}`,
        title,
        summary: plainText(r.abstractText, 600) || null,
        url,
        publishedAt,
        studyType,
        journal,
      },
    ];
  });
}
