import { describe, expect, it } from 'vitest';

import { createMemoryStorage } from '../../app/session-persistence';
import { BIX_PREFERENCE_KEY, createBixPreferenceStore, parseHidden } from './bix-preference';

describe('parseHidden', () => {
  it('is hidden only for a valid stored true', () => {
    expect(parseHidden(JSON.stringify({ v: 1, hidden: true }))).toBe(true);
    expect(parseHidden(JSON.stringify({ v: 1, hidden: false }))).toBe(false);
  });
  it('means shown for missing, corrupt, wrong version or wrong type', () => {
    for (const raw of [null, '', 'nope', '{"v":2,"hidden":true}', '{"v":1,"hidden":"yes"}', '{"hidden":true}', '[]', 'true']) {
      expect(parseHidden(raw), String(raw)).toBe(false);
    }
  });
});

describe('bix preference store', () => {
  it('starts shown, saves a change and restores it', () => {
    const storage = createMemoryStorage();
    const store = createBixPreferenceStore(storage);
    expect(store.getState().hidden).toBe(false);
    store.getState().setHidden(true);
    expect(storage.getItem(BIX_PREFERENCE_KEY)).toBe('{"v":1,"hidden":true}');
    expect(createBixPreferenceStore(storage).getState().hidden).toBe(true);
  });
  it('starts shown when the stored value is invalid, and survives blocked storage', () => {
    const storage = createMemoryStorage();
    storage.setItem(BIX_PREFERENCE_KEY, '{oops');
    expect(createBixPreferenceStore(storage).getState().hidden).toBe(false);
    const blocked = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
      removeItem: () => undefined,
    };
    const store = createBixPreferenceStore(blocked);
    store.getState().setHidden(true);
    expect(store.getState().hidden).toBe(true);
  });
});
