import { STORE_CATEGORY, UNKNOWN_CATEGORY, UNSUPPORTED_CATEGORY, VISIT_CATEGORY } from '../shopping/types';
import type { ShoppingItem } from '../shopping/types';
import type { Catalogue, CatalogueProduct } from './types';

const MIN_WORD_LENGTH = 3;

/** Lower-case words of at least three characters. Short words ("of", "a") would match almost anything. */
function words(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length >= MIN_WORD_LENGTH);
}

function matchesByName(item: ShoppingItem, product: CatalogueProduct): boolean {
  const wanted = words(item.name);
  if (wanted.length === 0) return false;
  const haystack = [product.name, product.brand, product.model ?? '', ...product.keywords].join(' ').toLowerCase();
  return wanted.some((word) => haystack.includes(word));
}

/**
 * Products that may suit an item. An `unsupported` item has none. A taxonomy category returns every product of
 * that category (grading then separates exact from approximate). A manual `unknown` item matches by name.
 * S12: a `store` item returns every product of its store; a `visit` item has nothing to choose.
 * The result keeps catalogue order, so it is stable.
 */
export function candidates(item: ShoppingItem, catalogue: Catalogue): CatalogueProduct[] {
  if (item.category === UNSUPPORTED_CATEGORY || item.category === VISIT_CATEGORY) return [];
  if (item.category === STORE_CATEGORY) {
    return item.storeId === undefined ? [] : catalogue.products.filter((product) => product.storeId === item.storeId);
  }
  if (item.category === UNKNOWN_CATEGORY) {
    return catalogue.products.filter((product) => matchesByName(item, product));
  }
  return catalogue.products.filter((product) => product.category === item.category);
}
