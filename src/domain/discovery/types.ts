/** How a product relates to a list item. A product can carry several; `badge` shows the strongest. */
export type Grade = 'exact' | 'different-brand' | 'approximate' | 'over-budget';
export type SortKey = 'best' | 'price' | 'brand';

/** One catalogue product (the fields discovery needs from `products.json`). */
export interface CatalogueProduct {
  id: string;
  name: string;
  brand: string;
  model?: string;
  category: string;
  subcategory?: string;
  attributes: Readonly<Record<string, string>>;
  priceInr: number;
  storeId: string;
  floor: string;
  illustration: string;
  keywords: readonly string[];
}

/** One store (the fields discovery needs from `stores.json`). */
export interface CatalogueStore {
  id: string;
  name: string;
  floor: string;
  /** S12: a meal place offered in the Restaurant lists. */
  restaurant?: boolean;
}

export interface Catalogue {
  products: readonly CatalogueProduct[];
  stores: ReadonlyMap<string, CatalogueStore>;
  /** S12: floor names and their order (lowest first), for store lists grouped by floor. */
  floors?: ReadonlyMap<string, { name: string; order: number }>;
}

export interface ProductMatch {
  product: CatalogueProduct;
  store: CatalogueStore;
  /** Every grade that applies. Never empty: `exact` alone when nothing else applies. */
  grades: readonly Grade[];
  /** The strongest grade: over-budget, then different-brand, then approximate, then exact. */
  badge: Grade;
  /** Attribute keys the shopper asked for that the product satisfies. */
  matchedAttributes: readonly string[];
  /** Templated explanation. No AI text. */
  reason: string;
}

/** One stop to hand to routing: a store with the items to buy there. */
export interface ChosenStop {
  storeId: string;
  storeName: string;
  floor: string;
  itemIds: readonly string[];
  /** The chosen product for each item in `itemIds` (same order). `null` for a visit-only item (S12). */
  productIds: readonly (string | null)[];
}
