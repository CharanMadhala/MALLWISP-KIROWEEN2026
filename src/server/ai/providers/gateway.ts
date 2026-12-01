import type { FetchLike } from '../http';
import type { AiProvider } from '../types';

import { openAiCompatibleComplete } from './openai-compatible';

export interface GatewayOptions {
  apiKey: string;
  baseUrl: string;
  model: string;
  fetchImpl: FetchLike;
}

/**
 * Netlify AI Gateway through its OpenAI-compatible URL. The request shape is assumed from the
 * Netlify docs and has not been checked live (see decision 0014).
 */
export function createGatewayProvider(options: GatewayOptions): AiProvider {
  const url = `${options.baseUrl.replace(/\/+$/, '')}/chat/completions`;
  return {
    name: 'gateway',
    model: options.model,
    complete: (request) =>
      openAiCompatibleComplete(
        { name: 'gateway', model: options.model, url, bearerToken: options.apiKey, fetchImpl: options.fetchImpl },
        request,
      ),
  };
}
