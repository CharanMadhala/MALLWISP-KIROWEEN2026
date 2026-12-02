import { describe, expect, it } from 'vitest';

import { createMemoryStorage, SESSION_KEY } from './session-persistence';
import { createSessionStore } from './session-store';

function stored(storage: ReturnType<typeof createMemoryStorage>): unknown {
  return JSON.parse(storage.getItem(SESSION_KEY) ?? 'null');
}

describe('Session_Store', () => {
  it('starts fresh with no notice when nothing is stored', () => {
    const state = createSessionStore(createMemoryStorage()).getState();
    expect(state.completedSteps).toEqual([]);
    expect(state.selectedStoreId).toBeNull();
    expect(state.paused).toBe(false);
    expect(state.restoreNotice).toBe(false);
  });

  it('restores a valid stored session at creation', () => {
    const storage = createMemoryStorage();
    storage.setItem(
      SESSION_KEY,
      JSON.stringify({
        schemaVersion: 5,
        completedSteps: ['welcome', 'assistant'],
        selectedStoreId: 'a',
        paused: true,
        shoppingList: [],
        assistantDraft: '',
        chosenProducts: {},
        start: null, preference: 'escalator', manualOrder: null, removedStoreIds: [], navigation: null,
      }),
    );
    const state = createSessionStore(storage).getState();
    expect(state.completedSteps).toEqual(['welcome', 'assistant']);
    expect(state.selectedStoreId).toBe('a');
    expect(state.paused).toBe(true);
    expect(state.restoreNotice).toBe(false);
  });

  it('discards invalid stored data, shows the notice and removes the key', () => {
    const storage = createMemoryStorage();
    storage.setItem(SESSION_KEY, 'not json');
    const state = createSessionStore(storage).getState();
    expect(state.completedSteps).toEqual([]);
    expect(state.restoreNotice).toBe(true);
    expect(storage.getItem(SESSION_KEY)).toBeNull();
  });

  it('completes only allowed steps', () => {
    const store = createSessionStore(createMemoryStorage());
    store.getState().completeStep('list');
    expect(store.getState().completedSteps).toEqual([]);
    store.getState().completeStep('welcome');
    expect(store.getState().completedSteps).toEqual(['welcome']);
  });

  it('writes the persisted slice after each change and leaves out the notice flag', () => {
    const storage = createMemoryStorage();
    storage.setItem(SESSION_KEY, 'bad');
    const store = createSessionStore(storage);
    store.getState().completeStep('welcome');
    store.getState().setSelectedStoreId('shop-1');
    store.getState().setPaused(true);
    expect(stored(storage)).toEqual({
      schemaVersion: 5,
      completedSteps: ['welcome'],
      selectedStoreId: 'shop-1',
      paused: true,
      shoppingList: [],
      assistantDraft: '',
      chosenProducts: {},
      start: null, preference: 'escalator', manualOrder: null, removedStoreIds: [], navigation: null,
    });
  });

  it('does not write when only the notice is dismissed', () => {
    const storage = createMemoryStorage();
    storage.setItem(SESSION_KEY, 'bad');
    const store = createSessionStore(storage);
    store.getState().dismissRestoreNotice();
    expect(store.getState().restoreNotice).toBe(false);
    expect(storage.getItem(SESSION_KEY)).toBeNull();
  });

  it('reset clears state and the stored session', () => {
    const storage = createMemoryStorage();
    const store = createSessionStore(storage);
    store.getState().completeStep('welcome');
    store.getState().setSelectedStoreId('x');
    store.getState().setPaused(true);
    store.getState().reset();
    const state = store.getState();
    expect(state.completedSteps).toEqual([]);
    expect(state.selectedStoreId).toBeNull();
    expect(state.paused).toBe(false);
    expect(storage.getItem(SESSION_KEY)).toBeNull();
  });

  it('keeps working when storage throws', () => {
    const store = createSessionStore({
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    });
    expect(() => {
      store.getState().completeStep('welcome');
      store.getState().reset();
    }).not.toThrow();
  });
});
