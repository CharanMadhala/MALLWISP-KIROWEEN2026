import { describe, expect, it } from 'vitest';

import { createMemoryStorage, loadSession, SESSION_KEY } from './session-persistence';
import type { NavigationProgress } from './session-schema';
import { createSessionStore } from './session-store';

const progress: NavigationProgress = {
  anchorNodeId: 'LGF-N075',
  order: ['ST-FF-001', 'ST-SF-008'],
  confirmedCheckpoints: 2,
  instructionsDone: 2,
  reachedStopIds: [],
  skippedStopIds: [],
  facilityStopIds: [],
  arrivedStopId: null,
  purchasedItemIds: [],
  purchasedAt: {},
  doneStoreIds: [],
  walkedM: 0,
  walkedMs: 0,
  exiting: false,
};

describe('navigation progress in the session', () => {
  it('saves progress and restores it after a reload', () => {
    const storage = createMemoryStorage();
    const store = createSessionStore(storage);
    store.getState().setNavigation(progress);
    expect(JSON.parse(storage.getItem(SESSION_KEY) ?? '{}')).toMatchObject({ schemaVersion: 7, navigation: progress });
    expect(createSessionStore(storage).getState().navigation).toEqual(progress);
  });

  it('confirming a route starts a fresh navigation and clears pause', () => {
    const store = createSessionStore(createMemoryStorage());
    store.getState().setNavigation(progress);
    store.getState().setPaused(true);
    store.getState().confirmRoute();
    expect(store.getState().navigation).toBeNull();
    expect(store.getState().paused).toBe(false);
  });

  it('Start over clears the progress', () => {
    const storage = createMemoryStorage();
    const store = createSessionStore(storage);
    store.getState().setNavigation(progress);
    store.getState().reset();
    expect(store.getState().navigation).toBeNull();
    expect(storage.getItem(SESSION_KEY)).toBeNull();
  });

  it('discards a stored session whose progress is not valid', () => {
    const storage = createMemoryStorage();
    createSessionStore(storage).getState().setNavigation(progress);
    const raw = JSON.parse(storage.getItem(SESSION_KEY) ?? '{}') as { navigation: Record<string, unknown> };
    raw.navigation['instructionsDone'] = 9;
    storage.setItem(SESSION_KEY, JSON.stringify(raw));
    expect(loadSession(storage).status).toBe('discarded');
  });

  it('discards a version 4 session (before navigation progress)', () => {
    const storage = createMemoryStorage();
    storage.setItem(
      SESSION_KEY,
      JSON.stringify({ schemaVersion: 4, completedSteps: [], selectedStoreId: null, paused: false, shoppingList: [], assistantDraft: '', chosenProducts: {}, start: null, preference: 'escalator', manualOrder: null, removedStoreIds: [] }),
    );
    expect(loadSession(storage).status).toBe('discarded');
  });
});
