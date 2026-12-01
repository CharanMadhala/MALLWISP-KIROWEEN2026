export type ItemSource = 'ai' | 'demo' | 'manual';

/** Category ids that are not taxonomy ids. `unsupported` has no catalogue match; `unknown` is a manual item. */
export const UNSUPPORTED_CATEGORY = 'unsupported';
export const UNKNOWN_CATEGORY = 'unknown';

export const MAX_ITEMS = 20;
export const MAX_NAME_LENGTH = 100;
export const MAX_BUDGET_RUPEES = 10_000_000;
export const MAX_DRAFT_LENGTH = 1000;

/** One entry of the shopper's list. Only the confirmed list reaches discovery. */
export interface ShoppingItem {
  /** `item-<n>`, unique within the list. */
  id: string;
  name: string;
  /** A taxonomy category id, `unsupported` or `unknown`. */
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
