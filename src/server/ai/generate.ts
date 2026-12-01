import { logAi } from './log';
import { withRetries } from './retry';
import type { AttemptResult } from './retry';
import type { AiError, AiProvider, AiResult, GenerateOptions, Prompt, StructuredSchema } from './types';
import { DEFAULT_MAX_RETRIES, DEFAULT_TIMEOUT_MS, DEFAULT_TOTAL_TIMEOUT_MS } from './types';

const defaultSleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

function parseAndValidate<T>(text: string, schema: StructuredSchema<T>): AttemptResult<T> {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: { code: 'invalid_output', message: 'The AI answer was not valid JSON' } };
  }
  const parsed = schema.zod.safeParse(json);
  if (!parsed.success) {
    return { ok: false, error: { code: 'invalid_output', message: 'The AI answer did not match the schema' } };
  }
  return { ok: true, value: parsed.data };
}

/**
 * Asks the providers in `options.chain`, in order, for an answer that matches `schema`.
 * Expected failures are returned as values. Output is validated, never repaired.
 */
export async function generateStructured<T>(
  schema: StructuredSchema<T>,
  prompt: Prompt,
  options: GenerateOptions,
): Promise<AiResult<T>> {
  const now = options.now ?? Date.now;
  const started = now();
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const deadline = started + (options.totalTimeoutMs ?? DEFAULT_TOTAL_TIMEOUT_MS);
  const maxRetries = options.maxRetries ?? DEFAULT_MAX_RETRIES;
  const sleep = options.sleep ?? defaultSleep;
  const random = options.random ?? Math.random;
  const cancelled = (): boolean => options.signal?.aborted === true;

  let lastError: AiError = { code: 'config', message: 'No AI provider is configured' };
  let totalAttempts = 0;
  let badReply = false;

  for (const [index, provider] of options.chain.entries()) {
    if (cancelled()) return { ok: false, error: { code: 'unavailable', message: 'The request was cancelled' } };
    // Scripted is local and instant, so the deadline never blocks it. Live providers stop at the deadline.
    const live = provider.name !== 'scripted';
    if (live && now() >= deadline) {
      lastError = { code: 'timeout', message: 'The AI took too long' };
      continue;
    }
    const outcome = await runProvider(provider, schema, prompt, {
      timeoutMs: () => (live ? Math.max(1, Math.min(timeoutMs, deadline - now())) : timeoutMs),
      // The scripted provider is deterministic, so retrying it cannot help.
      maxRetries: provider.name === 'scripted' ? 0 : maxRetries,
      sleep,
      random,
      signal: options.signal,
      shouldStop: () => cancelled() || (live && now() >= deadline),
    });
    totalAttempts += outcome.attempts;
    if (outcome.result.ok) {
      return {
        ok: true,
        data: outcome.result.value,
        meta: {
          provider: provider.name,
          model: provider.model,
          attempts: totalAttempts,
          durationMs: now() - started,
          fallbackUsed: index > 0,
        },
      };
    }
    lastError = outcome.result.error;
    if (lastError.code === 'invalid_output') badReply = true;
    logAi({
      event: 'provider_failed',
      code: lastError.code,
      schema: schema.name,
      promptVersion: prompt.version,
      provider: provider.name,
      attempt: outcome.attempts,
      ms: now() - started,
    });
    if (cancelled()) return { ok: false, error: { code: 'unavailable', message: 'The request was cancelled' } };
  }
  return { ok: false, error: lastError, badReply };
}

async function runProvider<T>(
  provider: AiProvider,
  schema: StructuredSchema<T>,
  prompt: Prompt,
  options: {
    timeoutMs: () => number;
    maxRetries: number;
    sleep: (ms: number) => Promise<void>;
    random: () => number;
    signal?: AbortSignal;
    shouldStop: () => boolean;
  },
): Promise<{ result: AttemptResult<T>; attempts: number }> {
  return withRetries<T>(
    async () => {
      const reply = await provider.complete({
        prompt,
        schemaName: schema.name,
        jsonSchema: schema.json,
        timeoutMs: options.timeoutMs(),
        signal: options.signal,
      });
      if (!reply.ok) return { ok: false, error: reply.error };
      return parseAndValidate(reply.text, schema);
    },
    { maxRetries: options.maxRetries, sleep: options.sleep, random: options.random, shouldStop: options.shouldStop },
  );
}
