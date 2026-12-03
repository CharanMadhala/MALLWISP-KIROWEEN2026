import { z } from 'zod';

import { postJson } from '../http';
import type { FetchLike } from '../http';
import type { AiProvider, ProviderRequest, ProviderResult } from '../types';

export const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com';

const responseSchema = z.object({
  candidates: z
    .array(
      z.object({
        content: z.object({ parts: z.array(z.object({ text: z.string().optional() })) }).optional(),
        finishReason: z.string().optional(),
      }),
    )
    .optional(),
  promptFeedback: z.object({ blockReason: z.string().optional() }).optional(),
});

export interface GeminiOptions {
  apiKey: string;
  model: string;
  fetchImpl: FetchLike;
  baseUrl?: string;
}

/** Size keywords Gemini's structured output cannot serve at our schema's scale (decision 0032). */
const GEMINI_DROPPED_KEYWORDS = new Set(['$schema', 'maxLength', 'minLength', 'maxItems', 'minItems']);

/**
 * The response schema sent to Gemini: the full schema minus size limits. Gemini rejects the full
 * extraction schema with "too many states for serving". Categories, attribute enums, required
 * fields and `additionalProperties: false` stay. The caller still validates every answer against
 * the full Zod schema, so the dropped limits are enforced after the call.
 */
export function toGeminiSchema(schema: unknown): unknown {
  if (Array.isArray(schema)) return schema.map(toGeminiSchema);
  if (schema === null || typeof schema !== 'object') return schema;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(schema)) {
    if (!GEMINI_DROPPED_KEYWORDS.has(key)) out[key] = toGeminiSchema(value);
  }
  return out;
}

/** Gemini REST `generateContent`. The key goes only in the `x-goog-api-key` header. */
export function createGeminiProvider(options: GeminiOptions): AiProvider {
  const base = options.baseUrl ?? GEMINI_BASE_URL;
  return {
    name: 'gemini',
    model: options.model,
    async complete(request: ProviderRequest): Promise<ProviderResult> {
      const url = `${base}/v1beta/models/${encodeURIComponent(options.model)}:generateContent`;
      const body = {
        systemInstruction: { parts: [{ text: request.prompt.system }] },
        contents: [{ role: 'user', parts: [{ text: request.prompt.user }] }],
        generationConfig: { responseMimeType: 'application/json', responseJsonSchema: toGeminiSchema(request.jsonSchema) },
      };
      const sent = await postJson(
        options.fetchImpl,
        url,
        { 'x-goog-api-key': options.apiKey },
        body,
        request.timeoutMs,
        request.signal,
      );
      if (!sent.ok) return sent;
      const parsed = responseSchema.safeParse(sent.json);
      if (!parsed.success) {
        return { ok: false, error: { code: 'invalid_output', message: 'Unexpected response shape from the AI provider' } };
      }
      if (parsed.data.promptFeedback?.blockReason !== undefined) {
        return { ok: false, error: { code: 'blocked', message: 'The AI provider blocked this request' } };
      }
      const candidate = parsed.data.candidates?.[0];
      if (candidate?.finishReason === 'SAFETY') {
        return { ok: false, error: { code: 'blocked', message: 'The AI provider blocked this request' } };
      }
      const text = candidate?.content?.parts[0]?.text;
      if (text === undefined || text.trim() === '') {
        return { ok: false, error: { code: 'invalid_output', message: 'The AI provider returned no text' } };
      }
      return { ok: true, text };
    },
  };
}
