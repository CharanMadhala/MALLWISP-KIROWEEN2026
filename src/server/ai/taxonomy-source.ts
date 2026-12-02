import { parseTaxonomy } from './taxonomy';
import type { Taxonomy } from './taxonomy';

/**
 * Builds the taxonomy from the raw contents of `categories.json`. Returns undefined when the data does
 * not pass `parseTaxonomy`, so handlers answer `config` instead of using a broken list.
 */
export function loadTaxonomy(raw: unknown): Taxonomy | undefined {
  const parsed = parseTaxonomy(structuredClone(raw));
  return parsed.ok ? parsed.taxonomy : undefined;
}

function idsOf(raw: unknown, key: string): string[] {
  if (typeof raw !== 'object' || raw === null) return [];
  const list = (raw as Record<string, unknown>)[key];
  if (!Array.isArray(list)) return [];
  return list.flatMap((entry: unknown) => {
    if (typeof entry !== 'object' || entry === null) return [];
    const id = (entry as Record<string, unknown>).id;
    return typeof id === 'string' ? [id] : [];
  });
}

/** Every landmark and store id in the dataset. The location handler rejects shortlist ids outside this set. */
export function loadKnownIds(landmarksRaw: unknown, storesRaw: unknown): ReadonlySet<string> {
  return new Set([...idsOf(landmarksRaw, 'landmarks'), ...idsOf(storesRaw, 'stores')]);
}
