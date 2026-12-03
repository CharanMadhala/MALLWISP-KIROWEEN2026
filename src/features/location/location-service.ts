import { z } from 'zod';
import type { AiLocationResult, Candidate } from '../../domain/location';

export type LocationFailure = 'unavailable' | 'timeout' | 'rate_limited' | 'invalid' | 'bad_request';

export type InterpretOutcome = { ok: true; result: AiLocationResult } | { ok: false; reason: LocationFailure };

export interface LocationService {
  /** Asks the AI to choose from `shortlist` (1 to 15 candidates). Never throws. */
  interpret(text: string, shortlist: readonly Candidate[], attemptKey: string): Promise<InterpretOutcome>;
}

export const LOCATION_ENDPOINT = '/.netlify/functions/location';
export const LOCATION_TIMEOUT_MS = 12000;

const envelope = z.union([
  z.object({ ok: z.literal(true), data: z.unknown() }),
  z.object({ ok: z.literal(false), error: z.object({ code: z.string().max(40) }) }),
]);
const dataSchema = z.object({
  result: z.object({
    candidates: z.array(z.object({ id: z.string().min(1).max(64), confidence: z.enum(['exact', 'probable', 'ambiguous', 'none']) })).max(5),
    question: z.string().max(300).optional(),
  }),
});

const FAILURE_BY_CODE: Record<string, LocationFailure> = {
  rate_limited: 'rate_limited',
  timeout: 'timeout',
  bad_request: 'bad_request',
  payload_too_large: 'bad_request',
  invalid_output: 'invalid',
};

type FetchFn = (input: string, init: RequestInit) => Promise<Response>;

export function createHttpLocationService(options: { fetchFn: FetchFn; sessionId: string; endpoint?: string; timeoutMs?: number }): LocationService {
  const endpoint = options.endpoint ?? LOCATION_ENDPOINT;
  const timeoutMs = options.timeoutMs ?? LOCATION_TIMEOUT_MS;
  return {
    async interpret(text, shortlist, attemptKey) {
      const controller = new AbortController();
      const timer = setTimeout(() => {
        controller.abort();
      }, timeoutMs);
      try {
        const response = await options.fetchFn(endpoint, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            sessionId: options.sessionId,
            attemptKey,
            text,
            candidates: shortlist.map((c) => ({ id: c.id, name: c.name, floor: c.floor, description: c.description.slice(0, 200) })),
          }),
          signal: controller.signal,
        });
        let json: unknown;
        try {
          json = await response.json();
        } catch {
          return { ok: false, reason: 'unavailable' };
        }
        const parsed = envelope.safeParse(json);
        if (!parsed.success) return { ok: false, reason: 'unavailable' };
        if (!parsed.data.ok) return { ok: false, reason: FAILURE_BY_CODE[parsed.data.error.code] ?? 'unavailable' };
        const data = dataSchema.safeParse(parsed.data.data);
        if (!data.success) return { ok: false, reason: 'invalid' };
        const { candidates, question } = data.data.result;
        return { ok: true, result: { candidates, ...(question !== undefined ? { question } : {}) } };
      } catch {
        return { ok: false, reason: controller.signal.aborted ? 'timeout' : 'unavailable' };
      } finally {
        clearTimeout(timer);
      }
    },
  };
}

export function failureMessage(reason: LocationFailure): string {
  switch (reason) {
    case 'timeout':
      return 'The assistant took too long. Your text is kept. Choose a place from the list or tap the map instead.';
    case 'rate_limited':
      return 'The assistant is busy right now. Your text is kept. Choose a place from the list or tap the map instead.';
    case 'bad_request':
      return 'That text could not be sent. Choose a place from the list or tap the map instead.';
    case 'invalid':
    case 'unavailable':
      return 'The assistant is unavailable. Your text is kept. Choose your place from the list or tap the map instead.';
  }
}

/** Test double: answers with a fixed outcome and records calls. */
export function createFakeLocationService(outcome: InterpretOutcome): LocationService & { calls: { text: string; ids: string[] }[] } {
  const calls: { text: string; ids: string[] }[] = [];
  return {
    calls,
    interpret(text, shortlist) {
      calls.push({ text, ids: shortlist.map((c) => c.id) });
      return Promise.resolve(outcome);
    },
  };
}
