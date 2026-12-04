// Pure helpers for the step-by-step "add an item" pop-up (S12). Everything comes from the catalogue, so the shopper
// can only pick categories, brands and price bands the demo mall actually has.
import type { CatalogueProduct, StorePick } from '../../domain/discovery';
import { itemForStore } from '../../domain/shopping/types';

export interface WizardGroup {
  id: string;
  label: string;
  categories: { id: string; label: string; count: number }[];
}

export interface PriceBand {
  /** Undefined means "any price". */
  maxRupees: number | undefined;
  label: string;
}

/** The finished choice, turned into a shopping item by the caller. */
export interface WizardResult {
  name: string;
  category: string;
  brands: string[];
  budgetRupees?: number;
  /** S12: set for a picked store or restaurant. */
  storeId?: string;
}

const GROUP_LABELS: Readonly<Record<string, string>> = {
  footwear: 'Footwear',
  apparel: 'Clothes',
  gifts: 'Gifts',
  decor: 'Home and decor',
  accessories: 'Watches, bags and jewellery',
  beauty: 'Beauty',
  electronics: 'Electronics',
  toys: 'Toys and games',
  books: 'Books and stationery',
};

/** `footwear.running-shoes` becomes "Running shoes". */
export function categoryName(category: string): string {
  const last = (category.split('.').pop() ?? category).replace(/-/g, ' ');
  return last.charAt(0).toUpperCase() + last.slice(1);
}

function groupName(id: string): string {
  return GROUP_LABELS[id] ?? id.charAt(0).toUpperCase() + id.slice(1);
}

/** Groups (footwear, clothes, ...) with their categories, in catalogue order. Only categories with products appear. */
export function wizardGroups(products: readonly CatalogueProduct[]): WizardGroup[] {
  const groups = new Map<string, Map<string, number>>();
  for (const product of products) {
    const groupId = product.category.split('.')[0] ?? product.category;
    const categories = groups.get(groupId) ?? new Map<string, number>();
    categories.set(product.category, (categories.get(product.category) ?? 0) + 1);
    groups.set(groupId, categories);
  }
  return [...groups.entries()].map(([id, categories]) => ({
    id,
    label: groupName(id),
    categories: [...categories.entries()].map(([categoryId, count]) => ({ id: categoryId, label: categoryName(categoryId), count })),
  }));
}

/** Brands sold in a category, A to Z. */
export function brandsFor(products: readonly CatalogueProduct[], category: string): string[] {
  const brands = new Set(products.filter((p) => p.category === category).map((p) => p.brand));
  return [...brands].sort((a, b) => a.localeCompare(b, 'en'));
}

function roundUp(value: number): number {
  const step = value <= 2000 ? 250 : value <= 10000 ? 500 : 1000;
  return Math.ceil(value / step) * step;
}

/**
 * Up to three "Up to ₹X" bands taken from the real prices of the chosen category (and brands), plus "Any price".
 * The bands sit at about a third, two thirds and the top of the price range, rounded to friendly numbers.
 */
export function priceBands(products: readonly CatalogueProduct[], category: string, brands: readonly string[]): PriceBand[] {
  const prices = products
    .filter((p) => p.category === category && (brands.length === 0 || brands.includes(p.brand)))
    .map((p) => p.priceInr)
    .sort((a, b) => a - b);
  const bands: PriceBand[] = [];
  if (prices.length > 0) {
    const pick = (fraction: number) => prices[Math.min(prices.length - 1, Math.floor(fraction * (prices.length - 1)))] ?? 0;
    const caps = [...new Set([pick(1 / 3), pick(2 / 3), pick(1)].map(roundUp))];
    for (const cap of caps) {
      bands.push({ maxRupees: cap, label: `Up to ${new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(cap)}` });
    }
  }
  bands.push({ maxRupees: undefined, label: 'Any price' });
  return bands;
}

/** How many products match the current choice, shown as a hint on each step. */
export function matchCount(products: readonly CatalogueProduct[], category: string, brands: readonly string[], maxRupees?: number): number {
  return products.filter(
    (p) => p.category === category && (brands.length === 0 || brands.includes(p.brand)) && (maxRupees === undefined || p.priceInr <= maxRupees),
  ).length;
}

export function toResult(category: string, brands: readonly string[], maxRupees: number | undefined): WizardResult {
  return { name: categoryName(category), category, brands: [...brands], ...(maxRupees !== undefined ? { budgetRupees: maxRupees } : {}) };
}

/**
 * S12: the result for a picked store. A store with products becomes "Items from <store>" (chosen in Discover);
 * a restaurant or a store without products becomes a visit-only stop.
 */
export function storeResult(pick: StorePick): WizardResult {
  const item = itemForStore('item-0', pick, pick.productCount > 0);
  return { name: item.name, category: item.category, brands: [], storeId: pick.id };
}
