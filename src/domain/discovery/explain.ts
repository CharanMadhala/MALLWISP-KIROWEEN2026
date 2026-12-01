import { UNKNOWN_CATEGORY } from '../shopping/types';
import type { ShoppingItem } from '../shopping/types';
import type { CatalogueProduct } from './types';

const RUPEES = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

export function formatRupees(value: number): string {
  return RUPEES.format(value);
}

/** `footwear.running-shoes` becomes "running shoes". */
function categoryName(category: string): string {
  return (category.split('.').pop() ?? category).replace(/-/g, ' ');
}

function listOr(values: readonly string[]): string {
  if (values.length <= 1) return values.join('');
  return `${values.slice(0, -1).join(', ')} or ${values[values.length - 1] ?? ''}`;
}

/**
 * Explains a match in plain sentences built only from the item and the product. Each clause appears only
 * when the shopper asked for that thing (a brand, an attribute, a budget).
 */
export function explainMatch(item: ShoppingItem, product: CatalogueProduct): string {
  const parts: string[] = [];

  if (item.category === UNKNOWN_CATEGORY) {
    parts.push(`Matched by name only, so please check it is what you want.`);
  } else {
    parts.push(`Matches ${categoryName(item.category)}.`);
  }

  if (item.subcategory !== undefined && item.subcategory !== product.subcategory) {
    parts.push(
      `Type is ${product.subcategory ?? 'not stated'}, you asked for ${item.subcategory}.`,
    );
  }

  if (item.brands.length > 0) {
    const preferred = item.brands.some((brand) => brand.trim().toLowerCase() === product.brand.toLowerCase());
    parts.push(
      preferred
        ? `Brand ${product.brand} was requested.`
        : `Brand is ${product.brand}, not ${listOr(item.brands)}.`,
    );
  }

  for (const [key, wanted] of Object.entries(item.attributes)) {
    const actual = product.attributes[key];
    if (actual === undefined) continue;
    parts.push(actual === wanted ? `${key} ${actual} matches.` : `${key} is ${actual}, you asked for ${wanted}.`);
  }

  if (item.budgetRupees !== undefined) {
    parts.push(
      product.priceInr <= item.budgetRupees
        ? `Demo price ${formatRupees(product.priceInr)} is within your ${formatRupees(item.budgetRupees)} budget.`
        : `Demo price ${formatRupees(product.priceInr)} is ${formatRupees(product.priceInr - item.budgetRupees)} over your ${formatRupees(item.budgetRupees)} budget.`,
    );
  }

  return parts.join(' ');
}
