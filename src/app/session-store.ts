import { createStore, useStore } from 'zustand';
import type { StoreApi } from 'zustand';
import { MAX_DRAFT_LENGTH, MAX_ITEMS } from '../domain/shopping/types';
import type { ShoppingItem } from '../domain/shopping/types';
import { completeStep as completeJourneyStep, truncateFrom } from './journey';
import type { CompletedSteps, JourneyStepId } from './journey';
import { clearSession, getDefaultStorage, loadSession, saveSession } from './session-persistence';
import type { StorageLike } from './session-persistence';
import { emptySession } from './session-schema';

export interface SessionState {
  completedSteps: CompletedSteps;
  selectedStoreId: string | null;
  paused: boolean;
  shoppingList: readonly ShoppingItem[];
  assistantDraft: string;
  /** The product chosen for each item, by item id. At most one per item. */
  chosenProducts: Readonly<Record<string, string>>;
  /** In memory only. True when stored data was discarded at start. */
  restoreNotice: boolean;
  completeStep: (step: JourneyStepId) => void;
  setSelectedStoreId: (id: string | null) => void;
  setPaused: (paused: boolean) => void;
  setDraft: (text: string) => void;
  /** Replaces the list. A confirmed list is no longer confirmed, so the journey is cut back to `list`. */
  setShoppingList: (items: readonly ShoppingItem[]) => void;
  /** Adds an item. Returns false when the list is full. */
  addItem: (item: ShoppingItem) => boolean;
  updateItem: (id: string, patch: Partial<Omit<ShoppingItem, 'id'>>) => void;
  removeItem: (id: string) => void;
  /** Marks the list confirmed. Does nothing for an empty list. Returns whether it was confirmed. */
  confirmList: () => boolean;
  /** Chooses a product for a listed item, replacing any earlier choice. Discovery and later steps are cleared. */
  chooseProduct: (itemId: string, productId: string) => void;
  /** Removes the choice for an item. Discovery and later steps are cleared. */
  clearChoice: (itemId: string) => void;
  /** Drops choices whose product is not in `validProductIds` or whose item is not on the list. */
  pruneChoices: (validProductIds: ReadonlySet<string>) => void;
  /** Marks discovery complete when at least one product is chosen. Returns whether it did. */
  continueFromDiscovery: () => boolean;
  dismissRestoreNotice: () => void;
  reset: () => void;
}

export type SessionStore = StoreApi<SessionState>;
/** Shared empty value, so a list edit with no choices keeps the same reference. */
const NO_CHOICES: Readonly<Record<string, string>> = Object.freeze({});

/** Creates a store that restores a validated session at creation and saves the persisted slice after each change. */
export function createSessionStore(storage: StorageLike): SessionStore {
  const loaded = loadSession(storage);
  const initial = loaded.status === 'restored' ? loaded.session : emptySession();

  const store = createStore<SessionState>()((set, get) => ({
    completedSteps: initial.completedSteps,
    selectedStoreId: initial.selectedStoreId,
    paused: initial.paused,
    shoppingList: initial.shoppingList,
    assistantDraft: initial.assistantDraft,
    chosenProducts: initial.chosenProducts,
    restoreNotice: loaded.status === 'discarded',
    completeStep: (step) => {
      set((state) => ({ completedSteps: completeJourneyStep(state.completedSteps, step) }));
    },
    setSelectedStoreId: (id) => {
      set({ selectedStoreId: id });
    },
    setPaused: (paused) => {
      set({ paused });
    },
    setDraft: (text) => {
      set({ assistantDraft: text.slice(0, MAX_DRAFT_LENGTH) });
    },
    setShoppingList: (items) => {
      set((state) => ({
        shoppingList: items.slice(0, MAX_ITEMS),
        completedSteps: truncateFrom(state.completedSteps, 'list'),
        chosenProducts: NO_CHOICES,
      }));
    },
    addItem: (item) => {
      if (get().shoppingList.length >= MAX_ITEMS) return false;
      set((state) => ({
        shoppingList: [...state.shoppingList, item],
        completedSteps: truncateFrom(state.completedSteps, 'list'),
        chosenProducts: NO_CHOICES,
      }));
      return true;
    },
    updateItem: (id, patch) => {
      set((state) => ({
        shoppingList: state.shoppingList.map((item) => (item.id === id ? { ...item, ...patch } : item)),
        completedSteps: truncateFrom(state.completedSteps, 'list'),
        chosenProducts: NO_CHOICES,
      }));
    },
    removeItem: (id) => {
      set((state) => ({
        shoppingList: state.shoppingList.filter((item) => item.id !== id),
        completedSteps: truncateFrom(state.completedSteps, 'list'),
        chosenProducts: NO_CHOICES,
      }));
    },
    confirmList: () => {
      if (get().shoppingList.length === 0) return false;
      set((state) => ({ completedSteps: completeJourneyStep(state.completedSteps, 'list') }));
      return get().completedSteps.includes('list');
    },
    chooseProduct: (itemId, productId) => {
      if (!get().shoppingList.some((item) => item.id === itemId)) return;
      set((state) => ({
        chosenProducts: { ...state.chosenProducts, [itemId]: productId },
        completedSteps: truncateFrom(state.completedSteps, 'discover'),
      }));
    },
    clearChoice: (itemId) => {
      if (get().chosenProducts[itemId] === undefined) return;
      set((state) => ({
        chosenProducts: Object.fromEntries(Object.entries(state.chosenProducts).filter(([id]) => id !== itemId)),
        completedSteps: truncateFrom(state.completedSteps, 'discover'),
      }));
    },
    pruneChoices: (validProductIds) => {
      const { chosenProducts, shoppingList } = get();
      const itemIds = new Set(shoppingList.map((item) => item.id));
      const kept = Object.entries(chosenProducts).filter(
        ([itemId, productId]) => itemIds.has(itemId) && validProductIds.has(productId),
      );
      if (kept.length === Object.keys(chosenProducts).length) return;
      set((state) => ({
        chosenProducts: Object.fromEntries(kept),
        completedSteps: truncateFrom(state.completedSteps, 'discover'),
      }));
    },
    continueFromDiscovery: () => {
      if (Object.keys(get().chosenProducts).length === 0) return false;
      set((state) => ({ completedSteps: completeJourneyStep(state.completedSteps, 'discover') }));
      return get().completedSteps.includes('discover');
    },
    dismissRestoreNotice: () => {
      set({ restoreNotice: false });
    },
    reset: () => {
      const fresh = emptySession();
      set({
        completedSteps: fresh.completedSteps,
        selectedStoreId: fresh.selectedStoreId,
        paused: fresh.paused,
        shoppingList: fresh.shoppingList,
        assistantDraft: fresh.assistantDraft,
        chosenProducts: fresh.chosenProducts,
        restoreNotice: false,
      });
      clearSession(storage);
    },
  }));

  let previous = store.getState();
  store.subscribe((state) => {
    const changed =
      state.completedSteps !== previous.completedSteps ||
      state.selectedStoreId !== previous.selectedStoreId ||
      state.paused !== previous.paused ||
      state.shoppingList !== previous.shoppingList ||
      state.assistantDraft !== previous.assistantDraft ||
      state.chosenProducts !== previous.chosenProducts;
    previous = state;
    if (changed) {
      saveSession(storage, {
        completedSteps: state.completedSteps,
        selectedStoreId: state.selectedStoreId,
        paused: state.paused,
        shoppingList: [...state.shoppingList],
        assistantDraft: state.assistantDraft,
        chosenProducts: { ...state.chosenProducts },
      });
    }
  });

  return store;
}

/** The app store, created once from the default storage. Restores before the router is created. */
export const sessionStore: SessionStore = createSessionStore(getDefaultStorage());

export function useSession<T>(selector: (state: SessionState) => T): T {
  return useStore(sessionStore, selector);
}
