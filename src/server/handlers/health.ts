import type { AiDeps } from '../ai/runtime';

import { fail, ok } from './respond';

/** GET: reports which provider is primary and whether the taxonomy is loaded. No secrets. */
export function createHealthHandler(deps: AiDeps): (request: Request) => Promise<Response> {
  return (request) => {
    if (request.method !== 'GET') return Promise.resolve(fail('method_not_allowed', 'Use GET', { allow: 'GET' }));
    return Promise.resolve(
      ok({
        status: 'ok',
        provider: deps.env.provider,
        failedClosed: deps.env.failedClosed,
        taxonomyLoaded: deps.taxonomy !== undefined,
      }),
    );
  };
}
