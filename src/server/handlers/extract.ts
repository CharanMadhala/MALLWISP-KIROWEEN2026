import { z } from 'zod';

import type { AiDeps } from '../ai/runtime';
import { sanitiseText } from '../ai/sanitise';
import { buildExtractionSchema } from '../ai/schemas';
import { buildClarificationPrompt, CLARIFICATION_PROMPT_VERSION } from '../prompts/clarification';
import { buildExtractionPrompt, EXTRACTION_PROMPT_VERSION } from '../prompts/extraction';

import { guardRequest, runAi } from './pipeline';
import { fail, ok } from './respond';

export const MAX_TEXT_LENGTH = 1000;
const MAX_ITEM_TEXT_LENGTH = 300;

const sessionId = z.string().regex(/^[A-Za-z0-9_-]{8,64}$/);

const payloadSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('extract'), sessionId, text: z.string().max(MAX_TEXT_LENGTH) }),
  z.strictObject({
    kind: z.literal('clarify'),
    sessionId,
    itemKey: z.string().regex(/^[A-Za-z0-9_.-]{1,64}$/),
    itemText: z.string().max(MAX_ITEM_TEXT_LENGTH),
    answer: z.string().max(MAX_TEXT_LENGTH),
  }),
]);

/**
 * POST: extract a shopping list from text, or re-extract one item after a clarification answer.
 * The clarification round limit is counted here, not by the model.
 */
export function createExtractHandler(deps: AiDeps): (request: Request) => Promise<Response> {
  return async (request) => {
    const guarded = await guardRequest(request, deps);
    if (!guarded.ok) return guarded.response;

    const parsed = payloadSchema.safeParse(guarded.value);
    if (!parsed.success) return fail('bad_request', 'The request does not match the expected format');
    const payload = parsed.data;

    const texts =
      payload.kind === 'extract'
        ? [sanitiseText(payload.text, MAX_TEXT_LENGTH)]
        : [sanitiseText(payload.itemText, MAX_ITEM_TEXT_LENGTH), sanitiseText(payload.answer, MAX_TEXT_LENGTH)];
    const clean: string[] = [];
    for (const t of texts) {
      if (!t.ok) {
        return fail('bad_request', t.reason === 'too_long' ? 'The text is too long' : 'The text is empty');
      }
      clean.push(t.text);
    }

    if (deps.taxonomy === undefined) return fail('config', 'The product category list is not available yet');
    const schema = buildExtractionSchema(deps.taxonomy);

    const slot = deps.budget.consume(
      payload.sessionId,
      payload.kind === 'extract' ? { type: 'extraction' } : { type: 'clarification', itemKey: payload.itemKey },
    );
    if (!slot.ok) {
      if (slot.reason === 'global') return fail('rate_limited', 'The assistant is busy right now. Please try again in a few minutes or edit manually.');
      return fail(
        'rate_limited',
        payload.kind === 'extract'
          ? 'The assistant has already read your list. Please edit it manually.'
          : 'The assistant has asked enough questions about this item. Please edit it manually.',
      );
    }

    const [first = '', second = ''] = clean;
    const prompt =
      payload.kind === 'extract'
        ? buildExtractionPrompt(first, deps.taxonomy)
        : buildClarificationPrompt(first, second, deps.taxonomy);
    const result = await runAi(deps, request, schema, prompt);
    if (!result.ok) {
      if (result.refundable) slot.refund();
      return result.response;
    }
    return ok({
      result: result.data,
      meta: result.meta,
      promptVersion: payload.kind === 'extract' ? EXTRACTION_PROMPT_VERSION : CLARIFICATION_PROMPT_VERSION,
    });
  };
}
