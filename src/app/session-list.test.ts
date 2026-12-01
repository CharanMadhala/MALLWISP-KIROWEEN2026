import { describe, expect, it } from 'vitest';
import { createDemoItems } from '../domain/shopping/demo';
import { MAX_DRAFT_LENGTH, MAX_ITEMS } from '../domain/shopping/types';
import type { ShoppingItem } from '../domain/shopping/types';
import { createMemoryStorage, loadSession, SESSION_KEY } from './session-persistence';
import { createSessionStore } from './session-store';
import type { SessionStore } from './session-store';

function manual(n: number): ShoppingItem {
  return {
    id: `item-${String(n)}`,
    name: `Thing ${String(n)}`,
    category: 'unknown',
    brands: [],
    attributes: {},
    flagged: false,
    source: 'manual',
  };
}

function confirmedStore() {
  const storage = createMemoryStorage();
  const store = createSessionStore(storage);
  store.getState().setShoppingList(createDemoItems());
  store.getState().completeStep('welcome');
  store.getState().completeStep('assistant');
  expect(store.getState().confirmList()).toBe(true);
  store.getState().completeStep('discover');
  return { store, storage };
}

describe('shopping list in the session store', () => {
  it('saves the draft, truncated to the limit, and restores it', () => {
    const storage = createMemoryStorage();
    const store = createSessionStore(storage);
    store.getState().setDraft('x'.repeat(MAX_DRAFT_LENGTH + 50));
    expect(store.getState().assistantDraft).toHaveLength(MAX_DRAFT_LENGTH);
    expect(createSessionStore(storage).getState().assistantDraft).toHaveLength(MAX_DRAFT_LENGTH);
  });

  it('persists the list and restores it through the schema', () => {
    const { storage } = confirmedStore();
    const loaded = loadSession(storage);
    expect(loaded.status).toBe('restored');
    if (loaded.status === 'restored') {
      expect(loaded.session.shoppingList).toHaveLength(3);
      expect(loaded.session.completedSteps).toContain('list');
    }
  });

  it('refuses to confirm an empty list', () => {
    const store = createSessionStore(createMemoryStorage());
    store.getState().completeStep('welcome');
    store.getState().completeStep('assistant');
    expect(store.getState().confirmList()).toBe(false);
    expect(store.getState().completedSteps).not.toContain('list');
  });

  it.each<[string, (store: SessionStore) => void]>([
    ['an edit', (s) => { s.getState().updateItem('item-1', { name: 'Shoes' }); }],
    ['a removal', (s) => { s.getState().removeItem('item-1'); }],
    ['an addition', (s) => { s.getState().addItem(manual(9)); }],
    ['a new list', (s) => { s.getState().setShoppingList([manual(1)]); }],
  ])('un-confirms the list and everything after it on %s', (_name, act) => {
    const { store } = confirmedStore();
    act(store);
    expect(store.getState().completedSteps).toEqual(['welcome', 'assistant']);
  });

  it('refuses a 21st item', () => {
    const store = createSessionStore(createMemoryStorage());
    for (let n = 1; n <= MAX_ITEMS; n += 1) expect(store.getState().addItem(manual(n))).toBe(true);
    expect(store.getState().addItem(manual(99))).toBe(false);
    expect(store.getState().shoppingList).toHaveLength(MAX_ITEMS);
  });

  it('reset clears the list and the draft', () => {
    const { store, storage } = confirmedStore();
    store.getState().setDraft('hello');
    store.getState().reset();
    expect(store.getState().shoppingList).toEqual([]);
    expect(store.getState().assistantDraft).toBe('');
    expect(storage.getItem(SESSION_KEY)).toBeNull();
  });

  it('discards a stored session from the previous schema version with the notice', () => {
    const storage = createMemoryStorage();
    storage.setItem(
      SESSION_KEY,
      JSON.stringify({ schemaVersion: 1, completedSteps: ['welcome'], selectedStoreId: null, paused: false }),
    );
    const state = createSessionStore(storage).getState();
    expect(state.restoreNotice).toBe(true);
    expect(state.completedSteps).toEqual([]);
  });
});
