import { z } from 'zod';

import type { AiDeps } from '../ai/runtime';
import { sanitiseText } from '../ai/sanitise';
import { buildLocationSchema } from '../ai/schemas';
import { buildLocationPrompt, LOCATION_PROMPT_VERSION } from '../prompts/location';
import type { LocationCandidateInfo } from '../prompts/location';

import { guardRequest, runAi } from './pipeline';
import { fail, ok } from './respond';
import { MAX_TEXT_LENGTH } from './extract';

export const MAX_LOCATION_CANDIDATES = 15;

const idPattern = /^[A-Za-z0-9_.-]{1,64}$/;

const payloadSchema = z.strictObject({
  sessionId: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/),
  attemptKey: z.string().regex(idPattern),
  text: z.string().max(MAX_TEXT_LENGTH),
  candidates: z
    .array(
      z.strictObject({
        id: z.string().regex(idPattern),
        name: z.string().min(1).max(80),
        floor: z.string().min(1).max(8),
        description: z.string().max(200).optional(),
      }),
    )
    .min(1)
    .max(MAX_LOCATION_CANDIDATES),
});

/**
 * POST: interpret a start-location description against a shortlist the caller supplies. The
 * answer may only contain IDs from that shortlist; the app validates again against its data.
 */
export function createLocationHandler(deps: AiDeps): (request: Request) => Promise<Response> {
  return async (request) => {
    const guarded = await guardRequest(request, deps);
    if (!guarded.ok) return guarded.response;

    const parsed = payloadSchema.safeParse(guarded.value);
    if (!parsed.success) return fail('bad_request', 'The request does not match the expected format');
    const payload = parsed.data;

    const ids = payload.candidates.map((c) => c.id);
    if (new Set(ids).size !== ids.length) return fail('bad_request', 'Candidate IDs must be unique');

    if (deps.knownIds !== undefined && ids.some((id) => !deps.knownIds?.has(id))) {
      return fail('bad_request', 'A candidate is not a known landmark or store');
    }

    const text = sanitiseText(payload.text, MAX_TEXT_LENGTH);
    if (!text.ok) return fail('bad_request', text.reason === 'too_long' ? 'The text is too long' : 'The text is empty');

    const candidates: LocationCandidateInfo[] = [];
    for (const c of payload.candidates) {
      const name = sanitiseText(c.name, 80);
      const floor = sanitiseText(c.floor, 8);
      const description = c.description === undefined ? undefined : sanitiseText(c.description, 200);
      if (!name.ok || !floor.ok) return fail('bad_request', 'A candidate has an empty name or floor');
      candidates.push({
        id: c.id,
        name: name.text,
        floor: floor.text,
        ...(description?.ok === true ? { description: description.text } : {}),
      });
    }

    const slot = deps.budget.consume(payload.sessionId, { type: 'location', attemptKey: payload.attemptKey });
    if (!slot.ok) {
      if (slot.reason === 'global') return fail('rate_limited', 'The assistant is busy right now. Please try again in a few minutes or edit manually.');
      return fail('rate_limited', 'Location help has already been used for this attempt. Please choose from the list.');
    }

    const result = await runAi(deps, request, buildLocationSchema(ids), buildLocationPrompt(text.text, candidates));
    if (!result.ok) {
      if (result.refundable) slot.refund();
      return result.response;
    }
    return ok({ result: result.data, meta: result.meta, promptVersion: LOCATION_PROMPT_VERSION });
  };
}
