import type { Taxonomy } from '../ai/taxonomy';
import type { Prompt } from '../ai/types';

import { DATA_RULE, dataBlock, describeTaxonomy } from './shared';

export const CLARIFICATION_PROMPT_VERSION = 'clarification-1';

/** Re-extracts one item after the shopper answered a question. Both texts must be sanitised. */
export function buildClarificationPrompt(itemText: string, answer: string, taxonomy: Taxonomy): Prompt {
  const system = [
    'A shopper answered a clarifying question about one item on their shopping list.',
    'Return the updated list for that item only, as JSON that matches the supplied schema. No prose, no code fences.',
    'Use only these categories (or "unsupported" when none fits):',
    describeTaxonomy(taxonomy),
    'Use only attribute keys and values listed for the chosen category. Put anything else in "notes".',
    'Ask another question in "clarifications" only if a detail that changes matching is still missing.',
    DATA_RULE,
  ].join('\n');
  return {
    name: 'clarification',
    version: CLARIFICATION_PROMPT_VERSION,
    system,
    user: `Item:\n${dataBlock(itemText)}\nAnswer:\n${dataBlock(answer)}`,
    input: `${itemText} | ${answer}`,
  };
}
