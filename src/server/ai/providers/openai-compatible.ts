import { z } from 'zod';

import { postJson } from '../http';
import type { FetchLike } from '../http';
import type { ProviderName, ProviderRequest, ProviderResult } from '../types';

const responseSchema = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string().nullable().optional() }) })),
});

export interface OpenAiCompatibleOptions {
  name: ProviderName;
  model: string;
  /** Full chat completions URL. */
  url: string;
  bearerToken?: string;
  fetchImpl: FetchLike;
}

/** Shared by the Gateway and local providers: OpenAI-compatible chat completions. */
export async function openAiCompatibleComplete(
  options: OpenAiCompatibleOptions,
  request: ProviderRequest,
): Promise<ProviderResult> {
  const body = {
    model: options.model,
    messages: [
      { role: 'system', content: request.prompt.system },
      { role: 'user', content: request.prompt.user },
    ],
    response_format: {
      type: 'json_schema',
      json_schema: { name: request.schemaName, schema: request.jsonSchema, strict: true },
    },
  };
  const headers: Record<string, string> = {};
  if (options.bearerToken !== undefined) headers['authorization'] = `Bearer ${options.bearerToken}`;
  const sent = await postJson(options.fetchImpl, options.url, headers, body, request.timeoutMs, request.signal);
  if (!sent.ok) return sent;
  const parsed = responseSchema.safeParse(sent.json);
  if (!parsed.success) {
    return { ok: false, error: { code: 'invalid_output', message: 'Unexpected response shape from the AI provider' } };
  }
  const text = parsed.data.choices[0]?.message.content;
  if (text === undefined || text === null || text.trim() === '') {
    return { ok: false, error: { code: 'invalid_output', message: 'The AI provider returned no text' } };
  }
  return { ok: true, text };
}
