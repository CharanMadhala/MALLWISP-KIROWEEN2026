import { describe, expect, it } from 'vitest';

import { createDemoItems } from '../domain/shopping/demo';
import { createMemoryStorage, loadSession, SESSION_KEY } from './session-persistence';
import { createSessionStore } from './session-store';

const START = { nodeId: 'LGF-N075', label: 'Pillar B12', floor: 'LGF' };

function atDiscoverDone() {
  const storage = createMemoryStorage();
  const store = createSessionStore(storage);
  store.getState().setShoppingList(createDemoItems());
  store.getState().completeStep('welcome');
  store.getState().completeStep('assistant');
  store.getState().confirmList();
  store.getState().chooseProduct('item-1', 'PR-SHOE-0001');
  store.getState().continueFromDiscovery();
  return { store, storage };
}

function atRoute() {
  const ctx = atDiscoverDone();
  ctx.store.getState().setStart(START);
  ctx.store.getState().completePlanning();
  ctx.store.getState().confirmRoute();
  return ctx;
}

describe('session v4: start and route inputs', () => {
  it('defaults', () => {
    const { store } = atDiscoverDone();
    const s = store.getState();
    expect([s.start, s.preference, s.manualOrder, s.removedStoreIds]).toEqual([null, 'escalator', null, []]);
  });

  it('setStart stores the start and completes start, clearing planning and later', () => {
    const { store } = atRoute();
    store.getState().setStart({ ...START, nodeId: 'LGF-N076' });
    expect(store.getState().completedSteps).toEqual(['welcome', 'assistant', 'list', 'discover', 'start']);
    expect(store.getState().start?.nodeId).toBe('LGF-N076');
  });

  it('returnToRoute after Switch store restores discover, start and planning with the same start', () => {
    const { store } = atRoute();
    store.getState().chooseProduct('item-1', 'PR-SHOE-0002');
    expect(store.getState().completedSteps).toEqual(['welcome', 'assistant', 'list']);
    expect(store.getState().returnToRoute()).toBe(true);
    expect(store.getState().completedSteps).toEqual(['welcome', 'assistant', 'list', 'discover', 'start', 'planning']);
    expect(store.getState().start).toEqual(START);
  });

  it('returnToRoute without a stored start completes discover only and returns false', () => {
    const { store } = atDiscoverDone();
    expect(store.getState().returnToRoute()).toBe(false);
    expect(store.getState().completedSteps).toEqual(['welcome', 'assistant', 'list', 'discover']);
  });

  it('setStart without a finished discovery stores it but cannot complete the step', () => {
    const store = createSessionStore(createMemoryStorage());
    store.getState().setStart(START);
    expect(store.getState().completedSteps).toEqual([]);
  });

  it('clearStart removes it and truncates from start', () => {
    const { store } = atRoute();
    store.getState().clearStart();
    expect(store.getState().start).toBeNull();
    expect(store.getState().completedSteps).toEqual(['welcome', 'assistant', 'list', 'discover']);
  });

  it('planning and route complete in order', () => {
    const { store } = atRoute();
    expect(store.getState().completedSteps).toContain('route');
    const fresh = atDiscoverDone().store;
    fresh.getState().completePlanning();
    expect(fresh.getState().completedSteps).not.toContain('planning');
    fresh.getState().confirmRoute();
    expect(fresh.getState().completedSteps).not.toContain('route');
  });

  it('preference, order and removal truncate from route and keep planning', () => {
    for (const act of [
      (s: ReturnType<typeof atRoute>['store']) => s.getState().setPreference('lift'),
      (s: ReturnType<typeof atRoute>['store']) => s.getState().setManualOrder(['ST-FF-001']),
      (s: ReturnType<typeof atRoute>['store']) => s.getState().removeStop('ST-FF-001'),
    ]) {
      const { store } = atRoute();
      act(store);
      expect(store.getState().completedSteps).toEqual(['welcome', 'assistant', 'list', 'discover', 'start', 'planning']);
    }
  });

  it('setting the same preference changes nothing', () => {
    const { store } = atRoute();
    store.getState().setPreference('escalator');
    expect(store.getState().completedSteps).toContain('route');
  });

  it('removeStop drops the store from a manual order, ignores duplicates and restoreStop undoes it', () => {
    const { store } = atDiscoverDone();
    store.getState().setManualOrder(['A', 'B']);
    store.getState().removeStop('A');
    store.getState().removeStop('A');
    expect(store.getState().removedStoreIds).toEqual(['A']);
    expect(store.getState().manualOrder).toEqual(['B']);
    store.getState().restoreStop('A');
    expect(store.getState().removedStoreIds).toEqual([]);
  });

  it('changing the choices or the list clears the manual order and removals but keeps the start', () => {
    for (const change of [
      (s: ReturnType<typeof atRoute>['store']) => s.getState().chooseProduct('item-2', 'PR-SHIRT-0001'),
      (s: ReturnType<typeof atRoute>['store']) => s.getState().clearChoice('item-1'),
      (s: ReturnType<typeof atRoute>['store']) => s.getState().removeItem('item-2'),
      (s: ReturnType<typeof atRoute>['store']) => s.getState().updateItem('item-1', { name: 'Shoes' }),
      (s: ReturnType<typeof atRoute>['store']) => s.getState().setShoppingList(createDemoItems()),
      (s: ReturnType<typeof atRoute>['store']) => s.getState().pruneChoices(new Set()),
    ]) {
      const { store } = atRoute();
      store.getState().setManualOrder(['ST-FF-001']);
      store.getState().removeStop('ST-FF-007');
      change(store);
      expect(store.getState().manualOrder).toBeNull();
      expect(store.getState().removedStoreIds).toEqual([]);
      expect(store.getState().start).toEqual(START);
      expect(store.getState().completedSteps).not.toContain('start');
    }
  });

  it('persists and restores the new fields; reset clears them', () => {
    const { store, storage } = atRoute();
    store.getState().setPreference('stairs');
    store.getState().setManualOrder(['ST-FF-001', 'ST-SF-008']);
    store.getState().removeStop('ST-FF-007');
    const loaded = loadSession(storage);
    expect(loaded.status).toBe('restored');
    const restored = createSessionStore(storage).getState();
    expect([restored.start, restored.preference, restored.manualOrder, restored.removedStoreIds]).toEqual([START, 'stairs', ['ST-FF-001', 'ST-SF-008'], ['ST-FF-007']]);
    store.getState().reset();
    expect(store.getState().start).toBeNull();
    expect(storage.getItem(SESSION_KEY)).toBeNull();
  });

  it('discards a stored version 3 session with the notice', () => {
    const storage = createMemoryStorage();
    storage.setItem(SESSION_KEY, JSON.stringify({ schemaVersion: 3, completedSteps: ['welcome'], selectedStoreId: null, paused: false, shoppingList: [], assistantDraft: '', chosenProducts: {} }));
    const state = createSessionStore(storage).getState();
    expect(state.restoreNotice).toBe(true);
    expect(state.start).toBeNull();
  });
});
