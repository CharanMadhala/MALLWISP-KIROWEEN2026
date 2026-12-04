import { createStore, useStore } from 'zustand';
import type { StoreApi } from 'zustand';
import { isVisitItem, MAX_DRAFT_LENGTH, MAX_ITEMS } from '../domain/shopping/types';
import type { ShoppingItem } from '../domain/shopping/types';
import { completeStep as completeJourneyStep, truncateFrom } from './journey';
import type { CompletedSteps, JourneyStepId } from './journey';
import { clearSession, getDefaultStorage, loadSession, saveSession } from './session-persistence';
import type { StorageLike } from './session-persistence';
import { emptySession, MAX_CHOICES_PER_ITEM } from './session-schema';
import type { NavigationProgress, Preference, Start } from './session-schema';

export interface SessionState {
  completedSteps: CompletedSteps;
  selectedStoreId: string | null;
  paused: boolean;
  shoppingList: readonly ShoppingItem[];
  assistantDraft: string;
  /** The products chosen for each item, by item id (S12: several per item, each can be another store). */
  chosenProducts: Readonly<Record<string, readonly string[]>>;
  /** The confirmed start, or null. Node and store ids are re-validated against the data on use. */
  start: Start | null;
  preference: Preference;
  /** The shopper's own stop order as store ids, or null for the optimised order. */
  manualOrder: readonly string[] | null;
  removedStoreIds: readonly string[];
  /** Navigation progress, or null before navigation starts. */
  navigation: NavigationProgress | null;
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
  /**
   * Adds a product to a listed item's choices (S12). With `replace`, it becomes the item's only choice (Switch store).
   * Discovery and later steps are cleared.
   */
  chooseProduct: (itemId: string, productId: string, options?: { replace?: boolean }) => void;
  /** Removes one product from an item's choices, or all of them when `productId` is omitted. */
  clearChoice: (itemId: string, productId?: string) => void;
  /** Drops choices whose product is not in `validProductIds` or whose item is not on the list. */
  pruneChoices: (validProductIds: ReadonlySet<string>) => void;
  /** Marks discovery complete when at least one product is chosen or a visit-only item is on the list. Returns whether it did. */
  continueFromDiscovery: () => boolean;
  /**
   * "Back to route" after Switch store (S11): completes discovery and, when a start is stored, restores the start and
   * planning steps so `/route` opens directly. Returns false (nothing restored past discovery) when there is no start.
   */
  returnToRoute: () => boolean;
  /** Stores the start and completes `start`. Planning and later steps are cleared. */
  setStart: (start: Start) => void;
  /** Forgets the start and clears `start` and later steps. */
  clearStart: () => void;
  /** Changes the lift, escalator or stairs preference. The route and later steps are cleared. */
  setPreference: (preference: Preference) => void;
  /** Sets the shopper's order (null returns to the optimised order). The route and later steps are cleared. */
  setManualOrder: (order: readonly string[] | null) => void;
  /** Takes a store off the route without touching the list. */
  removeStop: (storeId: string) => void;
  restoreStop: (storeId: string) => void;
  completePlanning: () => void;
  confirmRoute: () => void;
  /** Stores navigation progress (S7). Pass null to clear it. */
  setNavigation: (navigation: NavigationProgress | null) => void;
  dismissRestoreNotice: () => void;
  reset: () => void;
}

export type SessionStore = StoreApi<SessionState>;
/** Shared empty value, so a list edit with no choices keeps the same reference. */
const NO_CHOICES: Readonly<Record<string, readonly string[]>> = Object.freeze({});
const NO_STORES: readonly string[] = Object.freeze([]);
const MAX_REMOVED = 20;

/** Route inputs that depend on which stores are chosen. Cleared whenever the list or the choices change. */
const CLEARED_ROUTE_INPUTS = { manualOrder: null, removedStoreIds: NO_STORES } as const;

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
    start: initial.start,
    preference: initial.preference,
    manualOrder: initial.manualOrder,
    removedStoreIds: initial.removedStoreIds,
    navigation: initial.navigation,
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
        ...CLEARED_ROUTE_INPUTS,
      }));
    },
    addItem: (item) => {
      if (get().shoppingList.length >= MAX_ITEMS) return false;
      set((state) => ({
        shoppingList: [...state.shoppingList, item],
        completedSteps: truncateFrom(state.completedSteps, 'list'),
        chosenProducts: NO_CHOICES,
        ...CLEARED_ROUTE_INPUTS,
      }));
      return true;
    },
    updateItem: (id, patch) => {
      set((state) => ({
        shoppingList: state.shoppingList.map((item) => (item.id === id ? { ...item, ...patch } : item)),
        completedSteps: truncateFrom(state.completedSteps, 'list'),
        chosenProducts: NO_CHOICES,
        ...CLEARED_ROUTE_INPUTS,
      }));
    },
    removeItem: (id) => {
      set((state) => ({
        shoppingList: state.shoppingList.filter((item) => item.id !== id),
        completedSteps: truncateFrom(state.completedSteps, 'list'),
        chosenProducts: NO_CHOICES,
        ...CLEARED_ROUTE_INPUTS,
      }));
    },
    confirmList: () => {
      if (get().shoppingList.length === 0) return false;
      set((state) => ({ completedSteps: completeJourneyStep(state.completedSteps, 'list') }));
      return get().completedSteps.includes('list');
    },
    chooseProduct: (itemId, productId, options) => {
      if (!get().shoppingList.some((item) => item.id === itemId)) return;
      const current = get().chosenProducts[itemId] ?? [];
      if (options?.replace !== true && (current.includes(productId) || current.length >= MAX_CHOICES_PER_ITEM)) return;
      const next = options?.replace === true ? [productId] : [...current, productId];
      set((state) => ({
        chosenProducts: { ...state.chosenProducts, [itemId]: next },
        completedSteps: truncateFrom(state.completedSteps, 'discover'),
        ...CLEARED_ROUTE_INPUTS,
      }));
    },
    clearChoice: (itemId, productId) => {
      const current = get().chosenProducts[itemId];
      if (current === undefined || (productId !== undefined && !current.includes(productId))) return;
      const left = productId === undefined ? [] : current.filter((id) => id !== productId);
      set((state) => ({
        chosenProducts: Object.fromEntries(
          Object.entries(state.chosenProducts)
            .map(([id, ids]): [string, readonly string[]] => [id, id === itemId ? left : ids])
            .filter(([, ids]) => ids.length > 0),
        ),
        completedSteps: truncateFrom(state.completedSteps, 'discover'),
        ...CLEARED_ROUTE_INPUTS,
      }));
    },
    pruneChoices: (validProductIds) => {
      const { chosenProducts, shoppingList } = get();
      const itemIds = new Set(shoppingList.map((item) => item.id));
      let dropped = false;
      const kept = Object.entries(chosenProducts)
        .map(([itemId, ids]): [string, readonly string[]] => {
          const valid = itemIds.has(itemId) ? ids.filter((id) => validProductIds.has(id)) : [];
          if (valid.length !== ids.length) dropped = true;
          return [itemId, valid];
        })
        .filter(([, ids]) => ids.length > 0);
      if (!dropped) return;
      set((state) => ({
        chosenProducts: Object.fromEntries(kept),
        completedSteps: truncateFrom(state.completedSteps, 'discover'),
        ...CLEARED_ROUTE_INPUTS,
      }));
    },
    continueFromDiscovery: () => {
      // S12: a visit-only item is a fixed stop, so it counts as a choice.
      if (Object.keys(get().chosenProducts).length === 0 && !get().shoppingList.some(isVisitItem)) return false;
      set((state) => ({ completedSteps: completeJourneyStep(state.completedSteps, 'discover') }));
      return get().completedSteps.includes('discover');
    },
    returnToRoute: () => {
      if (!get().continueFromDiscovery() || get().start === null) return false;
      // The start is still the confirmed one, so the start and planning steps are restored without visiting them again.
      set((state) => ({ completedSteps: completeJourneyStep(completeJourneyStep(state.completedSteps, 'start'), 'planning') }));
      return get().completedSteps.includes('planning');
    },
    setStart: (start) => {
      set((state) => ({ start, completedSteps: truncateFrom(state.completedSteps, 'planning') }));
      set((state) => ({ completedSteps: completeJourneyStep(state.completedSteps, 'start') }));
    },
    clearStart: () => {
      set((state) => ({ start: null, completedSteps: truncateFrom(state.completedSteps, 'start') }));
    },
    setPreference: (preference) => {
      if (get().preference === preference) return;
      set((state) => ({ preference, completedSteps: truncateFrom(state.completedSteps, 'route') }));
    },
    setManualOrder: (order) => {
      set((state) => ({ manualOrder: order === null ? null : order.slice(0, 8), completedSteps: truncateFrom(state.completedSteps, 'route') }));
    },
    removeStop: (storeId) => {
      const { removedStoreIds, manualOrder } = get();
      if (removedStoreIds.includes(storeId) || removedStoreIds.length >= MAX_REMOVED) return;
      set((state) => ({
        removedStoreIds: [...removedStoreIds, storeId],
        manualOrder: manualOrder === null ? null : manualOrder.filter((id) => id !== storeId),
        completedSteps: truncateFrom(state.completedSteps, 'route'),
      }));
    },
    restoreStop: (storeId) => {
      if (!get().removedStoreIds.includes(storeId)) return;
      set((state) => ({
        removedStoreIds: state.removedStoreIds.filter((id) => id !== storeId),
        completedSteps: truncateFrom(state.completedSteps, 'route'),
      }));
    },
    completePlanning: () => {
      set((state) => ({ completedSteps: completeJourneyStep(state.completedSteps, 'planning') }));
    },
    confirmRoute: () => {
      // A newly confirmed route starts a fresh navigation.
      set((state) => ({ completedSteps: completeJourneyStep(state.completedSteps, 'route'), navigation: null, paused: false }));
    },
    setNavigation: (navigation) => {
      set({ navigation });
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
        start: fresh.start,
        preference: fresh.preference,
        manualOrder: fresh.manualOrder,
        removedStoreIds: fresh.removedStoreIds,
        navigation: fresh.navigation,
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
      state.chosenProducts !== previous.chosenProducts ||
      state.start !== previous.start ||
      state.preference !== previous.preference ||
      state.manualOrder !== previous.manualOrder ||
      state.removedStoreIds !== previous.removedStoreIds ||
      state.navigation !== previous.navigation;
    previous = state;
    if (changed) {
      saveSession(storage, {
        completedSteps: state.completedSteps,
        selectedStoreId: state.selectedStoreId,
        paused: state.paused,
        shoppingList: [...state.shoppingList],
        assistantDraft: state.assistantDraft,
        chosenProducts: Object.fromEntries(Object.entries(state.chosenProducts).map(([id, ids]) => [id, [...ids]])),
        start: state.start,
        preference: state.preference,
        manualOrder: state.manualOrder === null ? null : [...state.manualOrder],
        removedStoreIds: [...state.removedStoreIds],
        navigation: state.navigation,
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
