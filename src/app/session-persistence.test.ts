import { describe, expect, it } from 'vitest';

import {
  clearSession,
  createMemoryStorage,
  getDefaultStorage,
  loadSession,
  saveSession,
  SESSION_KEY,
} from './session-persistence';
import type { StorageLike } from './session-persistence';

const session = {
  completedSteps: ['welcome', 'assistant'] as const,
  selectedStoreId: null,
  paused: true,
  shoppingList: [],
  assistantDraft: 'running shoes',
  chosenProducts: { 'item-1': ['PR-SHOE-0001'] },
  start: null,
  preference: 'escalator' as const,
  manualOrder: null,
  removedStoreIds: [],
  navigation: null,
};

function throwingStorage(): StorageLike {
  return {
    getItem: () => {
      throw new Error('blocked');
    },
    setItem: () => {
      throw new Error('quota');
    },
    removeItem: () => {
      throw new Error('blocked');
    },
  };
}

describe('session persistence', () => {
  it('reports empty when nothing is stored', () => {
    expect(loadSession(createMemoryStorage())).toEqual({ status: 'empty' });
  });

  it('round trips a session under the mallwisp.session key with a version', () => {
    const storage = createMemoryStorage();
    saveSession(storage, session);
    expect(JSON.parse(storage.getItem(SESSION_KEY) ?? 'null')).toEqual({ ...session, schemaVersion: 7 });
    expect(loadSession(storage)).toEqual({ status: 'restored', session: { ...session, schemaVersion: 7 } });
  });

  it('discards invalid JSON and removes the key', () => {
    const storage = createMemoryStorage();
    storage.setItem(SESSION_KEY, '{not json');
    expect(loadSession(storage)).toEqual({ status: 'discarded' });
    expect(storage.getItem(SESSION_KEY)).toBeNull();
  });

  it('discards data that fails the schema and removes the key', () => {
    const storage = createMemoryStorage();
    storage.setItem(SESSION_KEY, JSON.stringify({ schemaVersion: 1, completedSteps: [], selectedStoreId: null, paused: false }));
    expect(loadSession(storage)).toEqual({ status: 'discarded' });
    expect(storage.getItem(SESSION_KEY)).toBeNull();
  });

  it('discards an out-of-order completed set', () => {
    const storage = createMemoryStorage();
    storage.setItem(
      SESSION_KEY,
      JSON.stringify({ schemaVersion: 7, completedSteps: ['route'], selectedStoreId: null, paused: false, shoppingList: [], assistantDraft: '', chosenProducts: {}, start: null, preference: 'escalator', manualOrder: null, removedStoreIds: [], navigation: null }),
    );
    expect(loadSession(storage).status).toBe('discarded');
  });

  it('does not throw when storage throws on every call', () => {
    const storage = throwingStorage();
    expect(loadSession(storage)).toEqual({ status: 'discarded' });
    expect(() => saveSession(storage, session)).not.toThrow();
    expect(() => clearSession(storage)).not.toThrow();
  });

  it('does not throw when removeItem throws during a discard', () => {
    const storage = createMemoryStorage();
    storage.setItem(SESSION_KEY, 'garbage');
    const broken: StorageLike = {
      getItem: (key) => storage.getItem(key),
      setItem: (key, value) => {
        storage.setItem(key, value);
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    };
    expect(loadSession(broken)).toEqual({ status: 'discarded' });
  });

  it('clears a stored session', () => {
    const storage = createMemoryStorage();
    saveSession(storage, session);
    clearSession(storage);
    expect(storage.getItem(SESSION_KEY)).toBeNull();
  });

  it('falls back to a working in-memory storage when localStorage does not exist', () => {
    const storage = getDefaultStorage();
    storage.setItem('k', 'v');
    expect(storage.getItem('k')).toBe('v');
    storage.removeItem('k');
    expect(storage.getItem('k')).toBeNull();
  });
});
