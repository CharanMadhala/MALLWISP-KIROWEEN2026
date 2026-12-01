import { neutraliseDelimiters } from '../ai/sanitise';
import type { Prompt } from '../ai/types';

import { DATA_RULE, dataBlock } from './shared';

export const LOCATION_PROMPT_VERSION = 'location-1';

export interface LocationCandidateInfo {
  id: string;
  name: string;
  floor: string;
  description?: string;
}

/** Asks the model to pick from a shortlist. All texts must already be sanitised. */
export function buildLocationPrompt(text: string, candidates: readonly LocationCandidateInfo[]): Prompt {
  const list = candidates
    .map((c) => `- ${c.id} | ${neutraliseDelimiters(c.name)} | floor ${neutraliseDelimiters(c.floor)}${c.description === undefined ? '' : ` | ${neutraliseDelimiters(c.description)}`}`)
    .join('\n');
  const system = [
    'You help a shopper say where they are in a mall.',
    'Choose only from the candidate IDs below. Never invent an ID, a coordinate or a floor.',
    'Answer only with JSON that matches the supplied schema. Confidence is one of exact, probable, ambiguous, none.',
    'If you cannot tell, return the plausible candidates as ambiguous with one short question, or no candidates.',
    'Candidates (id | name | floor | description):',
    list,
    DATA_RULE,
  ].join('\n');
  return { name: 'location', version: LOCATION_PROMPT_VERSION, system, user: dataBlock(text), input: text };
}
