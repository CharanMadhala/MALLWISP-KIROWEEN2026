import { createCallBudget } from './budget';
import type { CallBudget } from './budget';
import { loadAiEnv } from './env';
import type { AiEnv, EnvSource } from './env';
import type { FetchLike } from './http';
import { createRateLimiter } from './rate-limit';
import type { RateLimiter } from './rate-limit';
import type { Taxonomy } from './taxonomy';

/** Everything a handler needs. Tests inject fakes; wrappers build it from the environment. */
export interface AiDeps {
  env: AiEnv;
  fetchImpl: FetchLike;
  limiter: RateLimiter;
  budget: CallBudget;
  /** Undefined when the taxonomy failed validation. Handlers answer `config` then. */
  taxonomy?: Taxonomy;
  /** Landmark and store ids from the dataset. When set, the location handler rejects other ids. */
  knownIds?: ReadonlySet<string>;
  sleep?: (ms: number) => Promise<void>;
  random?: () => number;
  now?: () => number;
}

export function createAiDeps(source: EnvSource, extras: Partial<AiDeps> = {}): AiDeps {
  const env = extras.env ?? loadAiEnv(source);
  return {
    env,
    fetchImpl: extras.fetchImpl ?? ((url, init) => fetch(url, init)),
    limiter:
      extras.limiter ?? createRateLimiter({ max: env.rateLimitMax, windowSeconds: env.rateLimitWindowSeconds }),
    budget: extras.budget ?? createCallBudget(),
    taxonomy: extras.taxonomy,
    knownIds: extras.knownIds,
    sleep: extras.sleep,
    random: extras.random,
    now: extras.now,
  };
}
