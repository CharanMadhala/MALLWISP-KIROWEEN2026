import type { SortKey } from '../../domain/discovery';

/** Products the shopper can compare at once, so the side-by-side view fits a phone with a sideways scroll. */
export const MAX_COMPARE = 4;
/** Tiles shown before "Show more". */
export const PAGE_SIZE = 12;

/** Screen-only state. The chosen products live in the session; nothing here is saved. */
export interface DiscoveryState {
  selectedItemId: string | undefined;
  sort: SortKey;
  /** Product ids picked for comparison, for the selected item only. */
  compare: readonly string[];
  compareOpen: boolean;
  /** How many tiles are shown, per item id. */
  shown: Readonly<Record<string, number>>;
  /** Items the shopper skipped because nothing matched. They stay on the list. */
  skipped: readonly string[];
}

export function initialState(firstItemId: string | undefined): DiscoveryState {
  return { selectedItemId: firstItemId, sort: 'best', compare: [], compareOpen: false, shown: {}, skipped: [] };
}

/** Switching items clears the comparison, because products of different items are not comparable. */
export function selectItem(state: DiscoveryState, itemId: string): DiscoveryState {
  if (state.selectedItemId === itemId) return state;
  return { ...state, selectedItemId: itemId, compare: [], compareOpen: false };
}

export function setSort(state: DiscoveryState, sort: SortKey): DiscoveryState {
  return state.sort === sort ? state : { ...state, sort };
}

export interface CompareResult {
  state: DiscoveryState;
  /** True when the product could not be added because four are already picked. */
  refused: boolean;
}

export function toggleCompare(state: DiscoveryState, productId: string): CompareResult {
  if (state.compare.includes(productId)) {
    const compare = state.compare.filter((id) => id !== productId);
    // The comparison view closes when fewer than two products are left.
    return { state: { ...state, compare, compareOpen: compare.length < 2 ? false : state.compareOpen }, refused: false };
  }
  if (state.compare.length >= MAX_COMPARE) return { state, refused: true };
  return { state: { ...state, compare: [...state.compare, productId] }, refused: false };
}

/** Opens the comparison. It needs at least two products. */
export function openCompare(state: DiscoveryState): DiscoveryState {
  return state.compare.length < 2 ? state : { ...state, compareOpen: true };
}

export function closeCompare(state: DiscoveryState): DiscoveryState {
  return state.compareOpen ? { ...state, compareOpen: false } : state;
}

export function visibleCount(state: DiscoveryState, itemId: string): number {
  return state.shown[itemId] ?? PAGE_SIZE;
}

export function showMore(state: DiscoveryState, itemId: string): DiscoveryState {
  return { ...state, shown: { ...state.shown, [itemId]: visibleCount(state, itemId) + PAGE_SIZE } };
}

export function skipItem(state: DiscoveryState, itemId: string): DiscoveryState {
  return state.skipped.includes(itemId) ? state : { ...state, skipped: [...state.skipped, itemId] };
}
