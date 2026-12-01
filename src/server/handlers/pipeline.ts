import { generateStructured } from '../ai/generate';
import { buildChain } from '../ai/providers';
import type { AiDeps } from '../ai/runtime';
import type { AiErrorCode, AiMeta, Prompt, StructuredSchema } from '../ai/types';

import { clientKey, fail, readJsonBody } from './respond';

export type Guarded<T> = { ok: true; value: T } | { ok: false; response: Response };

/** Method, rate limit and body checks shared by the AI handlers. Runs before any AI call. */
export async function guardRequest(request: Request, deps: AiDeps): Promise<Guarded<unknown>> {
  if (request.method !== 'POST') {
    return { ok: false, response: fail('method_not_allowed', 'Use POST', { allow: 'POST' }) };
  }
  const limit = deps.limiter.check(clientKey(request));
  if (!limit.ok) {
    return {
      ok: false,
      response: fail('rate_limited', 'Too many requests. Please wait a moment.', {
        'retry-after': String(limit.retryAfterSeconds),
      }),
    };
  }
  const body = await readJsonBody(request);
  if (!body.ok) return body;
  return { ok: true, value: body.json };
}

export interface PublicMeta {
  provider: AiMeta['provider'];
  model: string;
  attempts: number;
  durationMs: number;
  fallbackUsed: boolean;
}

/** Runs the provider chain. `fallbackUsed` is also true when the environment failed closed. */
export async function runAi<T>(
  deps: AiDeps,
  request: Request,
  schema: StructuredSchema<T>,
  prompt: Prompt,
): Promise<{ ok: true; data: T; meta: PublicMeta } | { ok: false; response: Response; refundable: boolean }> {
  const result = await generateStructured(schema, prompt, {
    chain: buildChain(deps.env, deps.fetchImpl),
    timeoutMs: deps.env.timeoutMs,
    totalTimeoutMs: deps.env.totalTimeoutMs,
    signal: request.signal,
    sleep: deps.sleep,
    random: deps.random,
    now: deps.now,
  });
  if (!result.ok) {
    return { ok: false, response: fail(result.error.code, result.error.message), refundable: result.badReply !== true && isRefundable(result.error.code) };
  }
  return {
    ok: true,
    data: result.data,
    meta: { ...result.meta, fallbackUsed: result.meta.fallbackUsed || deps.env.failedClosed },
  };
}

/** Only failures that are not the shopper's input give the budget slot back. Bad replies keep it spent so they cannot burn credits for free. */
export function isRefundable(code: AiErrorCode): boolean {
  return code === 'timeout' || code === 'unavailable' || code === 'rate_limited';
}
