import type { AiError, AiErrorCode } from './types';

export interface RetryOptions {
  maxRetries: number;
  sleep: (ms: number) => Promise<void>;
  random: () => number;
  /** Stops retrying when this returns true (for example the client went away). */
  shouldStop?: () => boolean;
}

export const BACKOFF_CAP_MS = 2000;
export const INVALID_OUTPUT_RETRIES = 1;

/** Backoff for retry number `n` (0-based): 250 ms doubling, plus up to 100 ms jitter, capped at 2 s. */
export function backoffMs(n: number, random: () => number): number {
  return Math.min(BACKOFF_CAP_MS, 250 * 2 ** n + Math.floor(random() * 100));
}

export function retriesAllowed(code: AiErrorCode, maxRetries: number): number {
  switch (code) {
    case 'timeout':
    case 'rate_limited':
    case 'unavailable':
      return maxRetries;
    case 'invalid_output':
      return Math.min(INVALID_OUTPUT_RETRIES, maxRetries);
    case 'config':
    case 'blocked':
      return 0;
  }
}

export type AttemptResult<T> = { ok: true; value: T } | { ok: false; error: AiError };

/**
 * Runs `attempt` until it succeeds or the bounded retry budget for its error is used up.
 * `attempts` is the number of times `attempt` ran.
 */
export async function withRetries<T>(
  attempt: (n: number) => Promise<AttemptResult<T>>,
  options: RetryOptions,
): Promise<{ result: AttemptResult<T>; attempts: number }> {
  let attempts = 0;
  for (;;) {
    const result = await attempt(attempts);
    attempts += 1;
    if (result.ok) return { result, attempts };
    const allowed = retriesAllowed(result.error.code, options.maxRetries);
    const retriesDone = attempts - 1;
    if (retriesDone >= allowed || options.shouldStop?.() === true) return { result, attempts };
    await options.sleep(backoffMs(retriesDone, options.random));
  }
}
