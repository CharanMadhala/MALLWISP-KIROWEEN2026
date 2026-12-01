import { detectFloor } from './floor';
import { MAX_LOCATION_TEXT, normalise } from './normalise';
import { parsePillar } from './pillar';
import { search } from './search';
import type { AiLocationResult, Candidate, LocationIndex, Resolution } from './types';

export const MAX_SHORTLIST = 15;

const NONE_QUESTION = 'I could not match that. Add a nearby store, a lift or a pillar number, or pick from the list.';

function none(question: string = NONE_QUESTION): Resolution {
  return { confidence: 'none', candidates: [], question, needsAi: false };
}

function byIdOrder(a: Candidate, b: Candidate): number {
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

function questionFor(candidates: readonly Candidate[]): string {
  const names = new Set(candidates.map((c) => c.name));
  if (names.size === 1) return `${candidates[0]?.name ?? 'That place'} is on more than one floor. Which floor are you on?`;
  if (candidates.every((c) => c.id.includes('-LIFT-'))) return 'Which lift is closest to you?';
  return 'Which of these is closest to you?';
}

/**
 * Picks at most MAX_SHORTLIST candidates. When the list is longer, it is taken round-robin across floors so every
 * floor stays represented (a plain slice by id dropped whole floors). The question then tells the shopper to add a floor.
 */
function capByFloor(candidates: Candidate[]): { list: Candidate[]; cut: boolean } {
  if (candidates.length <= MAX_SHORTLIST) return { list: candidates, cut: false };
  const byFloor = new Map<string, Candidate[]>();
  for (const c of candidates) byFloor.set(c.floor, [...(byFloor.get(c.floor) ?? []), c]);
  const groups = [...byFloor.values()];
  const picked: Candidate[] = [];
  for (let round = 0; picked.length < MAX_SHORTLIST; round += 1) {
    let any = false;
    for (const g of groups) {
      const c = g[round];
      if (c !== undefined && picked.length < MAX_SHORTLIST) {
        picked.push(c);
        any = true;
      }
    }
    if (!any) break;
  }
  const order = new Map(candidates.map((c, i) => [c.id, i]));
  picked.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  return { list: picked, cut: true };
}

/** Ambiguous results go to the shopper as choices; they never call the AI (decision 0021, narrows spec 4.5). */
function ambiguous(candidates: Candidate[]): Resolution {
  const { list, cut } = capByFloor(candidates);
  const base = questionFor(list);
  const question = cut ? `${base} Not every one is listed. Add a floor, for example "on the second floor", to narrow it.` : base;
  return { confidence: 'ambiguous', candidates: list, question, needsAi: false };
}

/**
 * Deterministic resolution (ai-and-data-integrity section 6). Never returns an id that is not in the index.
 * Only a single `probable` fuzzy hit may use the AI (`needsAi`); `exact` and `ambiguous` never do.
 */
export function resolveLocation(text: string, index: LocationIndex): Resolution {
  if (text.length > MAX_LOCATION_TEXT) return none('That is too long. Please use a short description.');
  const normalised = normalise(text);
  if (normalised === '') return none('Tell me where you are, for example a store, a lift or a pillar number.');

  const { floorId, rest } = detectFloor(normalised);
  const pillar = parsePillar(rest);

  if (pillar !== undefined) {
    if (!pillar.valid) return none(`There is no pillar ${pillar.column}${String(pillar.row)} on the plan. Pillars run A to H and 1 to 14.`);
    const suffix = `P-${pillar.column}${String(pillar.row)}`;
    const found = [...index.pillars.values()]
      .filter((c) => c.id.endsWith(`-${suffix}`) && (floorId === undefined || c.floor === floorId))
      .sort(byIdOrder);
    if (found.length === 1) return { confidence: 'exact', candidates: found, needsAi: false };
    if (found.length > 1) {
      return { confidence: 'ambiguous', candidates: found, question: `Pillar ${pillar.column}${String(pillar.row)} exists on several floors. Which floor are you on?`, needsAi: false };
    }
    return none(`Pillar ${pillar.column}${String(pillar.row)} is not on that floor. Check the number or pick from the list.`);
  }

  const scored = search(rest, index, floorId);
  if (scored.length === 0) {
    return floorId === undefined ? none() : none('I could not find that on this floor. Add a nearby store or lift, or pick from the list.');
  }
  const exact = scored.filter((s) => s.exact).map((s) => s.candidate);
  if (exact.length === 1) return { confidence: 'exact', candidates: exact, needsAi: false };
  if (exact.length > 1) return ambiguous(exact);
  const fuzzy = scored.map((s) => s.candidate);
  if (fuzzy.length === 1) return { confidence: 'probable', candidates: fuzzy, needsAi: true };
  return ambiguous(fuzzy);
}

/**
 * Keeps only ids that were in the shortlist, in shortlist order. An empty result is `none`.
 * Used after the AI answer has passed its schema.
 */
export function validateAiChoice(result: AiLocationResult, shortlist: readonly Candidate[]): Resolution {
  const chosen = new Set(result.candidates.filter((c) => c.confidence !== 'none').map((c) => c.id));
  const kept = shortlist.filter((c) => chosen.has(c.id));
  if (kept.length === 0) return none(result.question);
  const only = result.candidates.find((c) => c.id === kept[0]?.id);
  if (kept.length === 1 && (only?.confidence === 'exact' || only?.confidence === 'probable')) {
    return { confidence: only.confidence, candidates: kept, needsAi: false };
  }
  return {
    confidence: 'ambiguous',
    candidates: kept,
    question: result.question ?? 'Which of these is closest to you?',
    needsAi: false,
  };
}
