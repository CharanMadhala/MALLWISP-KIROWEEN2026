// Chooses one photo for a product from Openverse results (S11, I-19). Pure, so it is unit tested without network.

/** Licences the owner allowed (answer 1A). Never BY-SA, ND or NC. */
export const ALLOWED_LICENSES = new Set(['cc0', 'pdm', 'by']);

export interface OpenverseResult {
  id: string;
  title?: string | null | undefined;
  url: string;
  creator?: string | null | undefined;
  creator_url?: string | null | undefined;
  license: string;
  license_version?: string | null | undefined;
  license_url?: string | null | undefined;
  foreign_landing_url?: string | null | undefined;
  width?: number | null | undefined;
  height?: number | null | undefined;
  tags?: readonly { name: string }[] | null | undefined;
  mature?: boolean | null | undefined;
}

/** Words in a title or tag that point at logos, signs, adverts or shop fronts (owner answer 3A: no visible logos). */
const LOGO_WORDS = /\b(logo|logos|brand|branded|advert|advertisement|ad|billboard|sign|signage|storefront|store front|shop front|poster|banner|sticker|trademark)\b/i;

export interface PickOptions {
  /** Brand names that must not appear in the title or tags (a hint that the logo is visible). */
  brandWords: readonly string[];
  /** Photo ids already used by other products. */
  used: ReadonlySet<string>;
  minSize?: number;
}

/** Why a result was rejected, or undefined when it is acceptable. */
export function rejectReason(result: OpenverseResult, options: PickOptions): string | undefined {
  if (!ALLOWED_LICENSES.has(result.license.toLowerCase())) return `licence ${result.license}`;
  if (result.mature === true) return 'mature';
  if (options.used.has(result.id)) return 'already used';
  const min = options.minSize ?? 400;
  if ((result.width ?? 0) < min || (result.height ?? 0) < min) return 'too small';
  const text = [result.title ?? '', ...(result.tags ?? []).map((t) => t.name)].join(' ').toLowerCase();
  if (LOGO_WORDS.test(text)) return 'logo or sign words';
  for (const brand of options.brandWords) {
    const word = brand.toLowerCase().trim();
    if (word.length >= 3 && new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(text)) return `brand ${brand}`;
  }
  return undefined;
}

export interface Relevance {
  required: readonly string[];
  excluded: readonly string[];
  colour?: string | undefined;
  material?: string | undefined;
}

function textOf(result: OpenverseResult): string {
  return [result.title ?? '', ...(result.tags ?? []).map((t) => t.name)].join(' ').toLowerCase();
}

/**
 * How well a photo's title and tags fit the product: -1 when it does not show the product type (no required word,
 * or an excluded word), else 1 plus 2 for the colour and 1 for the material. Higher is better.
 */
export function relevanceScore(result: OpenverseResult, relevance: Relevance): number {
  const text = textOf(result);
  if (relevance.required.length > 0 && !relevance.required.some((w) => text.includes(w.toLowerCase()))) return -1;
  if (relevance.excluded.some((w) => text.includes(w.toLowerCase()))) return -1;
  let score = 1;
  if (relevance.colour !== undefined && text.includes(relevance.colour.toLowerCase())) score += 2;
  if (relevance.material !== undefined && text.includes(relevance.material.toLowerCase())) score += 1;
  return score;
}

/** Acceptable results from several searches, best fit first; ties keep the search and relevance order. */
export function rankCandidates(batches: readonly (readonly OpenverseResult[])[], options: PickOptions, relevance: Relevance): OpenverseResult[] {
  const seen = new Set<string>();
  const scored: { result: OpenverseResult; score: number; order: number }[] = [];
  let order = 0;
  for (const batch of batches) {
    for (const result of batch) {
      order += 1;
      if (seen.has(result.id)) continue;
      seen.add(result.id);
      if (rejectReason(result, options) !== undefined) continue;
      const score = relevanceScore(result, relevance);
      if (score >= 0) scored.push({ result, score, order });
    }
  }
  return scored.sort((a, b) => b.score - a.score || a.order - b.order).map((s) => s.result);
}

/** The first acceptable result, in the API's relevance order. */
export function pickPhoto(results: readonly OpenverseResult[], options: PickOptions): OpenverseResult | undefined {
  return results.find((result) => rejectReason(result, options) === undefined);
}

/** Credit line for CC BY photos; public-domain photos get a short note. */
export function creditLine(entry: { title: string; creator: string; license: string; licenseVersion: string }): string {
  if (entry.license === 'cc0' || entry.license === 'pdm') return 'Public domain photo';
  const title = entry.title === '' ? 'Photo' : `"${entry.title}"`;
  const by = entry.creator === '' ? '' : ` by ${entry.creator}`;
  return `${title}${by}, CC BY ${entry.licenseVersion}`.trim();
}
