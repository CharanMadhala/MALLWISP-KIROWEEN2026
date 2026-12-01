import { z } from 'zod';

import { logAi } from './log';
import type { ProviderName } from './types';
import { DEFAULT_TIMEOUT_MS, DEFAULT_TOTAL_TIMEOUT_MS } from './types';

export const DEFAULT_RATE_LIMIT_MAX = 20;
export const DEFAULT_RATE_LIMIT_WINDOW_SECONDS = 60;

export interface AiEnv {
  provider: ProviderName;
  model?: string;
  /** Model name used only by the Netlify AI Gateway (AI_GATEWAY_MODEL; AI_MODEL when the Gateway is primary). */
  gatewayModel?: string;
  geminiKey?: string;
  gatewayKey?: string;
  gatewayUrl?: string;
  localBaseUrl?: string;
  rateLimitMax: number;
  rateLimitWindowSeconds: number;
  timeoutMs: number;
  totalTimeoutMs: number;
  /** True when AI_PROVIDER was missing, unknown or incomplete and the scripted provider was chosen. */
  failedClosed: boolean;
}

export type EnvSource = Readonly<Record<string, string | undefined>>;

const text = z.string().trim().min(1).max(512).optional().catch(undefined);
const url = z.url({ protocol: /^https?$/ }).max(512).optional().catch(undefined);
const integer = (fallback: number, min: number, max: number) =>
  z.coerce.number().int().min(min).max(max).catch(fallback);

const envSchema = z.object({
  AI_PROVIDER: z.enum(['gemini', 'gateway', 'local', 'scripted']).optional().catch(undefined),
  AI_MODEL: text,
  AI_GATEWAY_MODEL: text,
  MALLWISP_GEMINI_API_KEY: text,
  NETLIFY_AI_GATEWAY_KEY: text,
  NETLIFY_AI_GATEWAY_URL: url,
  LOCAL_AI_BASE_URL: url,
  AI_RATE_LIMIT_MAX_REQUESTS: integer(DEFAULT_RATE_LIMIT_MAX, 1, 1000),
  AI_RATE_LIMIT_WINDOW_SECONDS: integer(DEFAULT_RATE_LIMIT_WINDOW_SECONDS, 1, 3600),
  AI_TIMEOUT_MS: integer(DEFAULT_TIMEOUT_MS, 500, 25000),
  AI_TOTAL_TIMEOUT_MS: integer(DEFAULT_TOTAL_TIMEOUT_MS, 1000, 60000),
});

function blankToUndefined(source: EnvSource): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {};
  for (const key of Object.keys(envSchema.shape)) {
    const value = source[key];
    out[key] = value === undefined || value.trim() === '' ? undefined : value;
  }
  return out;
}

/**
 * Reads and validates the AI environment. Fails closed: a missing, unknown or incomplete
 * primary provider selects the scripted provider, never a live one. Logs one line, no values.
 */
export function loadAiEnv(source: EnvSource): AiEnv {
  const v = envSchema.parse(blankToUndefined(source));
  const requested = v.AI_PROVIDER;
  // A Gateway primary may use AI_MODEL; a Gateway fallback needs its own AI_GATEWAY_MODEL.
  const gatewayModel = v.AI_GATEWAY_MODEL ?? (requested === 'gateway' ? v.AI_MODEL : undefined);

  const complete =
    requested === 'scripted' ||
    (requested === 'gemini' && v.MALLWISP_GEMINI_API_KEY !== undefined && v.AI_MODEL !== undefined) ||
    (requested === 'gateway' &&
      v.NETLIFY_AI_GATEWAY_KEY !== undefined &&
      v.NETLIFY_AI_GATEWAY_URL !== undefined &&
      gatewayModel !== undefined) ||
    (requested === 'local' && v.LOCAL_AI_BASE_URL !== undefined && v.AI_MODEL !== undefined);

  const failedClosed = !complete;
  if (failedClosed) logAi({ event: 'env_fail_closed', code: 'config', provider: 'scripted' });

  return {
    provider: complete && requested !== undefined ? requested : 'scripted',
    model: v.AI_MODEL,
    gatewayModel,
    geminiKey: v.MALLWISP_GEMINI_API_KEY,
    gatewayKey: v.NETLIFY_AI_GATEWAY_KEY,
    gatewayUrl: v.NETLIFY_AI_GATEWAY_URL,
    localBaseUrl: v.LOCAL_AI_BASE_URL,
    rateLimitMax: v.AI_RATE_LIMIT_MAX_REQUESTS,
    rateLimitWindowSeconds: v.AI_RATE_LIMIT_WINDOW_SECONDS,
    timeoutMs: v.AI_TIMEOUT_MS,
    totalTimeoutMs: v.AI_TOTAL_TIMEOUT_MS,
    failedClosed,
  };
}
