import type { FetchLike } from '../http';
import type { AiProvider } from '../types';

import { openAiCompatibleComplete } from './openai-compatible';

export interface LocalOptions {
  baseUrl: string;
  model: string;
  fetchImpl: FetchLike;
}

/** Local OpenAI-compatible server (for example Ollama) at `LOCAL_AI_BASE_URL`. No key. */
export function createLocalProvider(options: LocalOptions): AiProvider {
  const url = `${options.baseUrl.replace(/\/+$/, '')}/v1/chat/completions`;
  return {
    name: 'local',
    model: options.model,
    complete: (request) =>
      openAiCompatibleComplete({ name: 'local', model: options.model, url, fetchImpl: options.fetchImpl }, request),
  };
}
