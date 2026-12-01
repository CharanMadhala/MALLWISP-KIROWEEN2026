import type { Taxonomy } from '../ai/taxonomy';
import type { Prompt } from '../ai/types';

import { DATA_RULE, dataBlock, describeTaxonomy } from './shared';

export const EXTRACTION_PROMPT_VERSION = 'extraction-1';

/** Builds the shopping-list extraction prompt. `text` must already be sanitised. */
export function buildExtractionPrompt(text: string, taxonomy: Taxonomy): Prompt {
  const system = [
    'You turn a shopper request into a structured shopping list for a mall.',
    'Answer only with JSON that matches the supplied schema. No prose, no code fences.',
    'Use only these categories (or "unsupported" when none fits):',
    describeTaxonomy(taxonomy),
    'Use only attribute keys and values listed for the chosen category. Put anything else in "notes".',
    'Budgets are numbers in rupees. List each separate item once.',
    'If a missing detail would change which products match, add a short question to "clarifications". If you are unsure, ask rather than guess.',
    'Never invent stores, products, prices or floors.',
    DATA_RULE,
  ].join('\n');
  return { name: 'extraction', version: EXTRACTION_PROMPT_VERSION, system, user: dataBlock(text), input: text };
}
