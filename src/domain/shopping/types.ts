export type ItemSource = 'ai' | 'demo' | 'manual';

/** Category ids that are not taxonomy ids. `unsupported` has no catalogue match; `unknown` is a manual item. */
export const UNSUPPORTED_CATEGORY = 'unsupported';
export const UNKNOWN_CATEGORY = 'unknown';
/** S12: "Items from <store>": any product of the item's `storeId`. */
export const STORE_CATEGORY = 'store';
/** S12: a visit-only stop at the item's `storeId` (a store with no products, or a restaurant). Nothing to choose. */
export const VISIT_CATEGORY = 'visit';

export const MAX_ITEMS = 20;
export const MAX_NAME_LENGTH = 100;
export const MAX_BUDGET_RUPEES = 10_000_000;
export const MAX_DRAFT_LENGTH = 1000;

/** One entry of the shopper's list. Only the confirmed list reaches discovery. */
export interface ShoppingItem {
  /** `item-<n>`, unique within the list. */
  id: string;
  name: string;
  /** A taxonomy category id, `unsupported`, `unknown`, `store` or `visit`. */
  category: string;
  subcategory?: string;
  brands: string[];
  budgetRupees?: number;
  useCase?: string;
  notes?: string;
  attributes: Record<string, string>;
  /** A best guess the shopper should check. */
  flagged: boolean;
  source: ItemSource;
  /** S12: the store a `store` or `visit` item belongs to. Checked against the data on use. */
  storeId?: string;
}

/** The next unused `item-<n>` id for a list. */
export function nextItemId(items: readonly ShoppingItem[]): string {
  let highest = 0;
  for (const item of items) {
    const match = /^item-(\d+)$/.exec(item.id);
    if (match !== null) highest = Math.max(highest, Number(match[1]));
  }
  return `item-${String(highest + 1)}`;
}

export function isUnmatched(item: ShoppingItem): boolean {
  return item.category === UNSUPPORTED_CATEGORY;
}

/** A visit-only item: its stop is fixed and there is nothing to choose in Discover. */
export function isVisitItem(item: ShoppingItem): item is ShoppingItem & { storeId: string } {
  return item.category === VISIT_CATEGORY && item.storeId !== undefined;
}

/** An "Items from <store>" item: Discover shows only that store's products. */
export function isStoreItem(item: ShoppingItem): item is ShoppingItem & { storeId: string } {
  return item.category === STORE_CATEGORY && item.storeId !== undefined;
}

/**
 * The list item for a picked store (S12): a store that sells catalogue products becomes "Items from <store>"
 * (chosen in Discover); a store without products, or any restaurant, becomes a visit-only stop.
 */
export function itemForStore(
  id: string,
  store: { id: string; name: string; restaurant?: boolean },
  sellsProducts: boolean,
): ShoppingItem {
  const visit = store.restaurant === true || !sellsProducts;
  return {
    id,
    name: visit ? `Visit: ${store.name}` : `Items from ${store.name}`,
    category: visit ? VISIT_CATEGORY : STORE_CATEGORY,
    brands: [],
    attributes: {},
    flagged: false,
    source: 'manual',
    storeId: store.id,
  };
}
