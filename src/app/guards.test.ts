import { describe, expect, it } from 'vitest';

import { createGuard } from './guards';
import type { JourneyStepId } from './journey';
import { createMemoryStorage } from './session-persistence';
import { createSessionStore } from './session-store';

function storeWith(steps: readonly JourneyStepId[]) {
  const store = createSessionStore(createMemoryStorage());
  for (const step of steps) store.getState().completeStep(step);
  return store;
}

describe('createGuard', () => {
  it('redirects a step that is not allowed to the earliest incomplete route', () => {
    const result = createGuard(storeWith([]), 'route')({ params: {} });
    expect(result).toBeInstanceOf(Response);
    expect(result?.status).toBe(302);
    expect(result?.headers.get('Location')).toBe('/');
  });

  it('redirects to the route after the last completed step', () => {
    const result = createGuard(storeWith(['welcome', 'assistant']), 'done')({ params: {} });
    expect(result?.headers.get('Location')).toBe('/list');
  });

  it('returns null for an allowed step', () => {
    expect(createGuard(storeWith(['welcome']), 'assistant')({ params: {} })).toBeNull();
  });

  it('always allows welcome', () => {
    expect(createGuard(storeWith([]), 'welcome')({ params: {} })).toBeNull();
  });

  it('reads the store at call time, so a restored or changed session is respected', () => {
    const store = storeWith([]);
    const guard = createGuard(store, 'assistant');
    expect(guard({ params: {} })?.status).toBe(302);
    store.getState().completeStep('welcome');
    expect(guard({ params: {} })).toBeNull();
  });

  it('throws a 404 response for an invalid store id', () => {
    const store = storeWith(['welcome', 'assistant', 'list', 'discover', 'start', 'planning', 'route']);
    const guard = createGuard(store, 'navigate');
    let thrown: unknown;
    try {
      guard({ params: { storeId: 'bad id!' } });
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(Response);
    expect((thrown as Response).status).toBe(404);
    expect(guard({ params: { storeId: 'ok-id_1' } })).toBeNull();
  });
});
