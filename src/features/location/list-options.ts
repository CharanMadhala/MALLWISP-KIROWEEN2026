import { normalise } from '../../domain/location';
import type { Candidate, LocationIndex } from '../../domain/location';

/** Longest list shown at once. A search narrows it; pillars appear only through the search box. */
export const MAX_LIST_OPTIONS = 40;

function byName(a: Candidate, b: Candidate): number {
  return a.name < b.name ? -1 : a.name > b.name ? 1 : a.id < b.id ? -1 : 1;
}

/**
 * Places the shopper may pick by hand on one floor. Stores and facilities always; individual pillars only when the
 * search text matches them. Fire stairs and fire exits are not in the index, so they can never appear.
 */
export function listOptionsPage(index: LocationIndex, floor: string, search: string): { options: Candidate[]; total: number } {
  const query = normalise(search);
  const base = index.entries.map((entry) => entry.candidate).filter((c) => c.floor === floor);
  const pool = [...base];
  if (query !== '') pool.push(...[...index.pillars.values()].filter((c) => c.floor === floor));
  const matched =
    query === ''
      ? pool
      : pool.filter((c) => normalise(`${c.name} ${c.id.split('-').slice(-1)[0] ?? ''}`).includes(query));
  const sorted = matched.sort(byName);
  return { options: sorted.slice(0, MAX_LIST_OPTIONS), total: sorted.length };
}

export function listOptions(index: LocationIndex, floor: string, search: string): Candidate[] {
  return listOptionsPage(index, floor, search).options;
}
