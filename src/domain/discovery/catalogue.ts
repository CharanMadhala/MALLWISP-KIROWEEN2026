import type { Catalogue, CatalogueProduct, CatalogueStore } from './types';

/**
 * Joins products to stores. A product whose store is missing is dropped, so a tile can never point at a
 * store that does not exist (the dataset validator also reports such products).
 */
export function buildCatalogue(
  products: readonly CatalogueProduct[],
  stores: readonly CatalogueStore[],
): Catalogue {
  const byId = new Map<string, CatalogueStore>(stores.map((store) => [store.id, store]));
  return { products: products.filter((product) => byId.has(product.storeId)), stores: byId };
}
