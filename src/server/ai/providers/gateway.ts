import type { FetchLike } from '../http';
import type { AiProvider } from '../types';

import { createGeminiProvider } from './gemini';

export interface GatewayOptions {
  apiKey: string;
  /** `NETLIFY_AI_GATEWAY_URL`, for example `https://<site>.netlify.app/.netlify/ai`. */
  baseUrl: string;
  /** A Gemini model the Gateway serves, for example `gemini-3.5-flash-lite`. */
  model: string;
  fetchImpl: FetchLike;
}

/**
 * Netlify AI Gateway, called with the Gemini REST format (`/v1beta/models/{model}:generateContent`
 * and the `x-goog-api-key` header). Checked live on 3 December 2026 from a deployed function
 * (decision 0033). It is billed to Netlify credits and does not use the owner's Google key.
 * The Gateway only answers calls made from inside a Netlify function: direct calls from a PC
 * are refused on the Free plan.
 */
export function createGatewayProvider(options: GatewayOptions): AiProvider {
  const gemini = createGeminiProvider({
    apiKey: options.apiKey,
    model: options.model,
    fetchImpl: options.fetchImpl,
    baseUrl: options.baseUrl.replace(/\/+$/, ''),
  });
  return { name: 'gateway', model: options.model, complete: (request) => gemini.complete(request) };
}
