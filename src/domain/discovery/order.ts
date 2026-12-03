import type { ShoppingItem } from '../shopping/types';
import { explainMatch } from './explain';
import { gradeProduct, isPreferredBrand } from './grade';
import type { Catalogue, CatalogueProduct, ProductMatch, SortKey } from './types';

/** Exact first, then different brand or approximate, then over budget. Applies under every sort. */
function groupRank(match: ProductMatch): number {
  if (match.badge === 'exact') return 0;
  if (match.badge === 'over-budget') return 2;
  return 1;
}

function byId(a: ProductMatch, b: ProductMatch): number {
  return a.product.id < b.product.id ? -1 : a.product.id > b.product.id ? 1 : 0;
}

/** Builds the graded, explained matches for the candidates of one item. Products without a store are skipped. */
export function buildMatches(
  item: ShoppingItem,
  products: readonly CatalogueProduct[],
  catalogue: Catalogue,
): ProductMatch[] {
  const matches: ProductMatch[] = [];
  for (const product of products) {
    const store = catalogue.stores.get(product.storeId);
    if (store === undefined) continue;
    const grading = gradeProduct(item, product);
    matches.push({
      product,
      store,
      grades: grading.grades,
      badge: grading.badge,
      matchedAttributes: grading.matchedAttributes,
      reason: explainMatch(item, product),
    });
  }
  return matches;
}

/**
 * Orders matches without changing the input. The comparator is total (the product id is the last tie-break),
 * so the order never changes between renders. Under best and brand the group orders first; the sort orders inside a group.
 *  best:  preferred brand, then more matched attributes, then lower price.
 *  price: lowest price first across all groups (the badge still shows exact, other brand or over budget).
 *  brand: brand name A to Z, then lower price.
 */
export function orderMatches(item: ShoppingItem, matches: readonly ProductMatch[], sort: SortKey): ProductMatch[] {
  const preferred = (match: ProductMatch): number => (isPreferredBrand(item, match.product) ? 0 : 1);
  return [...matches].sort((a, b) => {
    // Price is a strict low-to-high order across every group, so the shown prices never jump (S12).
    if (sort !== 'price') {
      const group = groupRank(a) - groupRank(b);
      if (group !== 0) return group;
    }
    if (sort === 'best') {
      const brand = preferred(a) - preferred(b);
      if (brand !== 0) return brand;
      const attributes = b.matchedAttributes.length - a.matchedAttributes.length;
      if (attributes !== 0) return attributes;
    }
    if (sort === 'brand') {
      const brand = a.product.brand.localeCompare(b.product.brand, 'en');
      if (brand !== 0) return brand;
    }
    const price = a.product.priceInr - b.product.priceInr;
    if (price !== 0) return price;
    return byId(a, b);
  });
}
