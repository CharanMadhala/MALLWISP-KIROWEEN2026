import { UNKNOWN_CATEGORY } from '../shopping/types';
import type { ShoppingItem } from '../shopping/types';
import type { CatalogueProduct, Grade } from './types';

export interface Grading {
  grades: Grade[];
  badge: Grade;
  matchedAttributes: string[];
}

/** Strongest first. */
const BADGE_ORDER: readonly Grade[] = ['over-budget', 'different-brand', 'approximate', 'exact'];

export function isPreferredBrand(item: ShoppingItem, product: CatalogueProduct): boolean {
  const brand = product.brand.toLowerCase();
  return item.brands.some((wanted) => wanted.trim().toLowerCase() === brand);
}

/**
 * Grades one product against one item. Brand and budget are only checked when the shopper gave them.
 * A requested attribute the product does not list is neutral; one it lists with another value makes the
 * product approximate. A manual `unknown` item is always approximate, because it matched by name only.
 */
export function gradeProduct(item: ShoppingItem, product: CatalogueProduct): Grading {
  const flags = new Set<Grade>();
  const matchedAttributes: string[] = [];

  if (item.budgetRupees !== undefined && product.priceInr > item.budgetRupees) flags.add('over-budget');
  if (item.brands.length > 0 && !isPreferredBrand(item, product)) flags.add('different-brand');
  if (item.category === UNKNOWN_CATEGORY) flags.add('approximate');
  if (item.subcategory !== undefined && item.subcategory !== product.subcategory) flags.add('approximate');

  for (const [key, wanted] of Object.entries(item.attributes)) {
    const actual = product.attributes[key];
    if (actual === undefined) continue;
    if (actual === wanted) matchedAttributes.push(key);
    else flags.add('approximate');
  }

  if (flags.size === 0) flags.add('exact');
  const badge = BADGE_ORDER.find((grade) => flags.has(grade)) ?? 'exact';
  return { grades: BADGE_ORDER.filter((grade) => flags.has(grade)), badge, matchedAttributes };
}
