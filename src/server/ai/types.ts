import type { z } from 'zod';

export type AiErrorCode =
  | 'timeout'
  | 'rate_limited'
  | 'unavailable'
  | 'invalid_output'
  | 'config'
  | 'blocked';

export interface AiError {
  code: AiErrorCode;
  message: string;
}

export type ProviderName = 'gemini' | 'gateway' | 'local' | 'scripted';

export interface AiMeta {
  provider: ProviderName;
  model: string;
  attempts: number;
  durationMs: number;
  /** True when a provider other than the first one in the chain answered. */
  fallbackUsed: boolean;
}

export type AiResult<T> =
  | { ok: true; data: T; meta: AiMeta }
  /** adReply is true when any provider answered with output that failed validation, even if another error came last. */
  | { ok: false; error: AiError; badReply?: boolean };

/** A versioned prompt. `input` is the sanitised user text; the scripted provider keys on it. */
export interface Prompt {
  name: string;
  version: string;
  system: string;
  user: string;
  input: string;
}

/** A Zod schema plus its JSON-schema form, for providers that support structured output. */
export interface StructuredSchema<T> {
  name: string;
  zod: z.ZodType<T>;
  json: Record<string, unknown>;
}

export interface ProviderRequest {
  prompt: Prompt;
  schemaName: string;
  jsonSchema: Record<string, unknown>;
  timeoutMs: number;
  signal?: AbortSignal;
}

export type ProviderResult = { ok: true; text: string } | { ok: false; error: AiError };

export interface AiProvider {
  readonly name: ProviderName;
  readonly model: string;
  complete(request: ProviderRequest): Promise<ProviderResult>;
}

export interface GenerateOptions {
  /** Providers in failover order. */
  chain: readonly AiProvider[];
  timeoutMs?: number;
  /** Deadline for the whole request across retries and failover. Scripted still answers after it. */
  totalTimeoutMs?: number;
  maxRetries?: number;
  signal?: AbortSignal;
  /** Injected for tests. */
  sleep?: (ms: number) => Promise<void>;
  random?: () => number;
  now?: () => number;
}

export const DEFAULT_TIMEOUT_MS = 8000;
export const DEFAULT_TOTAL_TIMEOUT_MS = 20000;
export const DEFAULT_MAX_RETRIES = 2;
