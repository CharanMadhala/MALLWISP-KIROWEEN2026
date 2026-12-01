import type { AiEnv } from '../env';
import type { FetchLike } from '../http';
import type { AiProvider } from '../types';

import { createGatewayProvider } from './gateway';
import { createGeminiProvider } from './gemini';
import { createLocalProvider } from './local';
import { createScriptedProvider } from './scripted';

function gatewayFromEnv(env: AiEnv, fetchImpl: FetchLike): AiProvider | undefined {
  if (env.gatewayKey === undefined || env.gatewayUrl === undefined || env.gatewayModel === undefined) return undefined;
  return createGatewayProvider({ apiKey: env.gatewayKey, baseUrl: env.gatewayUrl, model: env.gatewayModel, fetchImpl });
}

/**
 * Failover chain: the primary provider, then the Gateway (only when both Gateway variables
 * and a Gateway model exist and it is not already primary), then scripted.
 */
export function buildChain(env: AiEnv, fetchImpl: FetchLike): AiProvider[] {
  const chain: AiProvider[] = [];
  if (env.provider === 'gemini' && env.geminiKey !== undefined && env.model !== undefined) {
    chain.push(createGeminiProvider({ apiKey: env.geminiKey, model: env.model, fetchImpl }));
  } else if (env.provider === 'local' && env.localBaseUrl !== undefined && env.model !== undefined) {
    chain.push(createLocalProvider({ baseUrl: env.localBaseUrl, model: env.model, fetchImpl }));
  } else if (env.provider === 'gateway') {
    const gateway = gatewayFromEnv(env, fetchImpl);
    if (gateway !== undefined) chain.push(gateway);
  }
  if (env.provider !== 'gateway' && env.provider !== 'scripted') {
    const gateway = gatewayFromEnv(env, fetchImpl);
    if (gateway !== undefined) chain.push(gateway);
  }
  chain.push(createScriptedProvider());
  return chain;
}
