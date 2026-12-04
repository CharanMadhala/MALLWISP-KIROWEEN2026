import { describe, expect, it } from 'vitest';
import { createDemoItems } from '../domain/shopping/demo';
import { itemForStore } from '../domain/shopping/types';
import { createMemoryStorage, loadSession, SESSION_KEY } from './session-persistence';
import { createSessionStore } from './session-store';

function confirmedStore() {
  const storage = createMemoryStorage();
  const store = createSessionStore(storage);
  store.getState().setShoppingList(createDemoItems());
  store.getState().completeStep('welcome');
  store.getState().completeStep('assistant');
  expect(store.getState().confirmList()).toBe(true);
  return { store, storage };
}

describe('chosen products in the session store', () => {
  it('starts with no choices and refuses to continue without one', () => {
    const { store } = confirmedStore();
    expect(store.getState().chosenProducts).toEqual({});
    expect(store.getState().continueFromDiscovery()).toBe(false);
    expect(store.getState().completedSteps).not.toContain('discover');
  });

  it('adds a second product for an item, ignores a repeat, and replace keeps only the new one (S12)', () => {
    const { store } = confirmedStore();
    store.getState().chooseProduct('item-1', 'PR-SHOE-0001');
    store.getState().chooseProduct('item-1', 'PR-SHOE-0002');
    store.getState().chooseProduct('item-1', 'PR-SHOE-0002');
    expect(store.getState().chosenProducts).toEqual({ 'item-1': ['PR-SHOE-0001', 'PR-SHOE-0002'] });
    store.getState().clearChoice('item-1', 'PR-SHOE-0001');
    expect(store.getState().chosenProducts).toEqual({ 'item-1': ['PR-SHOE-0002'] });
    store.getState().chooseProduct('item-1', 'PR-SHOE-0003', { replace: true });
    expect(store.getState().chosenProducts).toEqual({ 'item-1': ['PR-SHOE-0003'] });
  });

  it('ignores a choice for an item that is not on the list', () => {
    const { store } = confirmedStore();
    store.getState().chooseProduct('item-9', 'PR-SHOE-0001');
    expect(store.getState().chosenProducts).toEqual({});
  });

  it('continues once a product is chosen and marks discover complete', () => {
    const { store } = confirmedStore();
    store.getState().chooseProduct('item-1', 'PR-SHOE-0001');
    expect(store.getState().continueFromDiscovery()).toBe(true);
    expect(store.getState().completedSteps).toContain('discover');
  });

  it('clears the choice and cuts discover and later steps', () => {
    const { store } = confirmedStore();
    store.getState().chooseProduct('item-1', 'PR-SHOE-0001');
    store.getState().continueFromDiscovery();
    store.getState().clearChoice('item-1');
    expect(store.getState().chosenProducts).toEqual({});
    expect(store.getState().completedSteps).toEqual(['welcome', 'assistant', 'list']);
  });

  it('cuts discover when a different product is chosen after continuing', () => {
    const { store } = confirmedStore();
    store.getState().chooseProduct('item-1', 'PR-SHOE-0001');
    store.getState().continueFromDiscovery();
    store.getState().chooseProduct('item-2', 'PR-SHIRT-0001');
    expect(store.getState().completedSteps).not.toContain('discover');
  });

  it('does nothing when clearing an item with no choice', () => {
    const { store } = confirmedStore();
    const before = store.getState().chosenProducts;
    store.getState().clearChoice('item-1');
    expect(store.getState().chosenProducts).toBe(before);
  });

  it('prunes choices whose product is not in the catalogue and cuts discover', () => {
    const { store } = confirmedStore();
    store.getState().chooseProduct('item-1', 'PR-SHOE-0001');
    store.getState().chooseProduct('item-2', 'PR-SHIRT-0099');
    store.getState().continueFromDiscovery();
    store.getState().pruneChoices(new Set(['PR-SHOE-0001']));
    expect(store.getState().chosenProducts).toEqual({ 'item-1': ['PR-SHOE-0001'] });
    expect(store.getState().completedSteps).not.toContain('discover');
  });

  it('prune keeps everything when every choice is valid', () => {
    const { store } = confirmedStore();
    store.getState().chooseProduct('item-1', 'PR-SHOE-0001');
    store.getState().continueFromDiscovery();
    store.getState().pruneChoices(new Set(['PR-SHOE-0001']));
    expect(store.getState().completedSteps).toContain('discover');
  });

  it.each([
    ['an edit', (s: ReturnType<typeof confirmedStore>['store']) => { s.getState().updateItem('item-1', { name: 'Shoes' }); }],
    ['a removal', (s: ReturnType<typeof confirmedStore>['store']) => { s.getState().removeItem('item-3'); }],
    ['a new list', (s: ReturnType<typeof confirmedStore>['store']) => { s.getState().setShoppingList(createDemoItems()); }],
  ])('clears every choice on %s', (_name, act) => {
    const { store } = confirmedStore();
    store.getState().chooseProduct('item-1', 'PR-SHOE-0001');
    store.getState().continueFromDiscovery();
    act(store);
    expect(store.getState().chosenProducts).toEqual({});
    expect(store.getState().completedSteps).toEqual(['welcome', 'assistant']);
  });

  it('persists choices and restores them through the schema', () => {
    const { store, storage } = confirmedStore();
    store.getState().chooseProduct('item-1', 'PR-SHOE-0001');
    const loaded = loadSession(storage);
    expect(loaded.status).toBe('restored');
    if (loaded.status === 'restored') expect(loaded.session.chosenProducts).toEqual({ 'item-1': ['PR-SHOE-0001'] });
    expect(createSessionStore(storage).getState().chosenProducts).toEqual({ 'item-1': ['PR-SHOE-0001'] });
  });

  it('discards a stored version 2 session with the notice', () => {
    const storage = createMemoryStorage();
    storage.setItem(
      SESSION_KEY,
      JSON.stringify({
        schemaVersion: 2,
        completedSteps: ['welcome'],
        selectedStoreId: null,
        paused: false,
        shoppingList: [],
        assistantDraft: '',
      }),
    );
    const state = createSessionStore(storage).getState();
    expect(state.restoreNotice).toBe(true);
    expect(state.chosenProducts).toEqual({});
  });

  it('reset clears the choices', () => {
    const { store } = confirmedStore();
    store.getState().chooseProduct('item-1', 'PR-SHOE-0001');
    store.getState().reset();
    expect(store.getState().chosenProducts).toEqual({});
  });
});

describe('S12: visit-only items', () => {
  it('lets discovery continue with only a visit-only item, and keeps its store id through a reload', () => {
    const storage = createMemoryStorage();
    const store = createSessionStore(storage);
    store.getState().setShoppingList([itemForStore('item-1', { id: 'ST-TF-010', name: 'Game Zone Arcade' }, false)]);
    store.getState().completeStep('welcome');
    store.getState().completeStep('assistant');
    expect(store.getState().confirmList()).toBe(true);
    expect(store.getState().continueFromDiscovery()).toBe(true);
    const restored = loadSession(storage);
    expect(restored.status).toBe('restored');
    if (restored.status === 'restored') expect(restored.session.shoppingList[0]?.storeId).toBe('ST-TF-010');
  });
});
