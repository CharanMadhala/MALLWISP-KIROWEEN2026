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
}

export interface Catalogue {
  products: readonly CatalogueProduct[];
  stores: ReadonlyMap<string, CatalogueStore>;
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
  productIds: readonly string[];
}
