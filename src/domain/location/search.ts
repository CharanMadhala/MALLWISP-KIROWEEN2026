import { FILLER } from './normalise';
import type { Candidate, LocationIndex } from './types';

export const FUZZY_THRESHOLD = 0.82;
const MIN_FUZZY_LENGTH = 4;
const MAX_WINDOW = 5;

function bigrams(text: string): Map<string, number> {
  const counts = new Map<string, number>();
  const padded = text.replace(/ /g, '_');
  for (let i = 0; i < padded.length - 1; i += 1) {
    const pair = padded.slice(i, i + 2);
    counts.set(pair, (counts.get(pair) ?? 0) + 1);
  }
  return counts;
}

/** Dice coefficient on character bigrams: 1 for equal strings, 0 for nothing in common. */
export function dice(a: string, b: string): number {
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return 0;
  const left = bigrams(a);
  const right = bigrams(b);
  let shared = 0;
  for (const [pair, count] of left) shared += Math.min(count, right.get(pair) ?? 0);
  return (2 * shared) / (a.length - 1 + (b.length - 1));
}

export interface Scored {
  candidate: Candidate;
  /** 1 for an exact name or alias, otherwise the fuzzy score. */
  score: number;
  exact: boolean;
}

/** Every run of 1 to 5 consecutive meaningful words in the text. */
function windows(text: string): string[] {
  const words = text.split(' ').filter((word) => word.length > 0 && !FILLER.has(word));
  const out = new Set<string>();
  for (let start = 0; start < words.length; start += 1) {
    for (let length = 1; length <= MAX_WINDOW && start + length <= words.length; length += 1) {
      out.add(words.slice(start, start + length).join(' '));
    }
  }
  return [...out];
}

/** Scores every landmark and store against the text. Pillars are not searched. Sorted best first, then by id. */
export function search(text: string, index: LocationIndex, floorId?: string): Scored[] {
  const grams = windows(text);
  if (grams.length === 0) return [];
  const scored: Scored[] = [];
  for (const entry of index.entries) {
    if (floorId !== undefined && entry.candidate.floor !== floorId) continue;
    let best = 0;
    let exact = false;
    for (const term of entry.terms) {
      for (const gram of grams) {
        if (gram === term) {
          exact = true;
          best = 1;
        } else if (!exact && gram.length >= MIN_FUZZY_LENGTH && term.length >= MIN_FUZZY_LENGTH) {
          best = Math.max(best, dice(gram, term));
        }
      }
    }
    if (exact || best >= FUZZY_THRESHOLD) scored.push({ candidate: entry.candidate, score: best, exact });
  }
  return scored.sort((a, b) => b.score - a.score || (a.candidate.id < b.candidate.id ? -1 : 1));
}
