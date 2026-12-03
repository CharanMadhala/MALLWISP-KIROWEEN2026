import { describe, expect, it } from 'vitest';
import categories from '../../../data/mall/hollow-moon/categories.json';
import products from '../../../data/mall/hollow-moon/products.json';
import scenarios from '../../../data/mall/hollow-moon/scenarios.json';
import stores from '../../../data/mall/hollow-moon/stores.json';
import { createDemoItems } from '../shopping/demo';
import type { ShoppingItem } from '../shopping/types';
import { buildCatalogue, matchesForItem, sharedStoreItemNames, stopsFromChoices } from './index';
import type { Catalogue, CatalogueProduct } from './index';
import { candidates } from './candidates';
import { gradeProduct } from './grade';
import { orderMatches } from './order';

const catalogue = buildCatalogue(
  products.products as unknown as CatalogueProduct[],
  stores.stores,
);
const [shoes, shirt, gift] = createDemoItems() as [ShoppingItem, ShoppingItem, ShoppingItem];

function item(overrides: Partial<ShoppingItem>): ShoppingItem {
  return {
    id: 'item-9',
    name: 'Thing',
    category: 'footwear.running-shoes',
    brands: [],
    attributes: {},
    flagged: false,
    source: 'manual',
    ...overrides,
  };
}

function product(overrides: Partial<CatalogueProduct>): CatalogueProduct {
  return {
    id: 'PR-TEST-0001',
    name: 'Test shoe',
    brand: 'Nike',
    category: 'footwear.running-shoes',
    attributes: {},
    priceInr: 3000,
    storeId: 'ST-FF-001',
    floor: 'FF',
    illustration: 'x',
    keywords: [],
    ...overrides,
  };
}

describe('catalogue', () => {
  it('drops products whose store is missing', () => {
    const built = buildCatalogue([product({}), product({ id: 'PR-TEST-0002', storeId: 'ST-NOPE-001' })], [
      { id: 'ST-FF-001', name: 'Nike', floor: 'FF' },
    ]);
    expect(built.products.map((p) => p.id)).toEqual(['PR-TEST-0001']);
  });

  it('keeps every real product (each joins to a real store)', () => {
    expect(catalogue.products).toHaveLength(products.products.length);
  });
});

describe('candidates', () => {
  it('returns every product of the category', () => {
    const found = candidates(shoes, catalogue);
    expect(found.length).toBeGreaterThan(0);
    expect(found.every((p) => p.category === 'footwear.running-shoes')).toBe(true);
  });

  it('returns nothing for an unsupported item', () => {
    expect(candidates(item({ category: 'unsupported' }), catalogue)).toEqual([]);
  });

  it('matches an unknown (manual) item by words in the name, brand or keywords', () => {
    const found = candidates(item({ category: 'unknown', name: 'Nike running' }), catalogue);
    expect(found.length).toBeGreaterThan(0);
    expect(candidates(item({ category: 'unknown', name: 'zzzqqq' }), catalogue)).toEqual([]);
    expect(candidates(item({ category: 'unknown', name: 'a of' }), catalogue)).toEqual([]);
  });
});

describe('gradeProduct', () => {
  it('is exact when nothing differs', () => {
    const grading = gradeProduct(item({ brands: ['Nike'], budgetRupees: 4000 }), product({}));
    expect(grading.grades).toEqual(['exact']);
    expect(grading.badge).toBe('exact');
  });

  it('flags a different brand, ignoring case', () => {
    expect(gradeProduct(item({ brands: ['adidas'] }), product({})).badge).toBe('different-brand');
    expect(gradeProduct(item({ brands: ['nIkE'] }), product({})).badge).toBe('exact');
  });

  it('flags over budget and gives it the strongest badge', () => {
    const grading = gradeProduct(item({ brands: ['Adidas'], budgetRupees: 2000 }), product({}));
    expect(grading.grades).toEqual(['over-budget', 'different-brand']);
    expect(grading.badge).toBe('over-budget');
  });

  it('treats a price equal to the budget as within budget', () => {
    expect(gradeProduct(item({ budgetRupees: 3000 }), product({})).badge).toBe('exact');
  });

  it('flags a differing attribute or subcategory as approximate and a missing attribute as neutral', () => {
    const differing = gradeProduct(item({ attributes: { colour: 'red' } }), product({ attributes: { colour: 'blue' } }));
    expect(differing.badge).toBe('approximate');
    const missing = gradeProduct(item({ attributes: { colour: 'red' } }), product({}));
    expect(missing.badge).toBe('exact');
    const matching = gradeProduct(item({ attributes: { colour: 'red' } }), product({ attributes: { colour: 'red' } }));
    expect(matching.matchedAttributes).toEqual(['colour']);
    expect(gradeProduct(item({ subcategory: 'trail' }), product({ subcategory: 'road' })).badge).toBe('approximate');
  });

  it('marks an unknown item approximate', () => {
    expect(gradeProduct(item({ category: 'unknown' }), product({})).badge).toBe('approximate');
  });
});

describe('demo list ordering (real catalogue)', () => {
  const ordered = matchesForItem(shoes, catalogue, 'best');

  it('puts Nike and Adidas within budget first', () => {
    const exact = ordered.filter((m) => m.badge === 'exact');
    expect(exact.length).toBeGreaterThan(0);
    expect(exact.every((m) => ['Nike', 'Adidas'].includes(m.product.brand) && m.product.priceInr <= 4000)).toBe(true);
    expect(ordered.slice(0, exact.length).every((m) => m.badge === 'exact')).toBe(true);
  });

  it('puts over-budget products last', () => {
    const firstOver = ordered.findIndex((m) => m.badge === 'over-budget');
    if (firstOver !== -1) expect(ordered.slice(firstOver).every((m) => m.badge === 'over-budget')).toBe(true);
    expect(ordered.some((m) => m.badge === 'different-brand')).toBe(true);
  });

  it('is identical on every call and for shuffled input', () => {
    const again = matchesForItem(shoes, catalogue, 'best');
    expect(again.map((m) => m.product.id)).toEqual(ordered.map((m) => m.product.id));
    const reversed = orderMatches(shoes, [...ordered].reverse(), 'best');
    expect(reversed.map((m) => m.product.id)).toEqual(ordered.map((m) => m.product.id));
  });

  it('keeps the group order under the brand sort', () => {
    const list = matchesForItem(shoes, catalogue, 'brand');
    const ranks = list.map((m) => (m.badge === 'exact' ? 0 : m.badge === 'over-budget' ? 2 : 1));
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
  });

  it('sorts strictly from the lowest to the highest price under the price sort, for every demo item (S12)', () => {
    for (const target of [shoes, shirt, gift]) {
      const prices = matchesForItem(target, catalogue, 'price').map((m) => m.product.priceInr);
      expect(prices.length).toBeGreaterThan(2);
      expect(prices).toEqual([...prices].sort((a, b) => a - b));
    }
  });

  it('orders exact matches by brand under the brand sort', () => {
    const byBrand = matchesForItem(shoes, catalogue, 'brand').filter((m) => m.badge === 'exact');
    expect(byBrand.map((m) => m.product.brand)).toEqual([...byBrand.map((m) => m.product.brand)].sort((a, b) => a.localeCompare(b, 'en')));
  });

  it('breaks price ties by product id', () => {
    const a = product({ id: 'PR-TEST-0002' });
    const b = product({ id: 'PR-TEST-0001' });
    const built = buildCatalogue([a, b], [{ id: 'ST-FF-001', name: 'Nike', floor: 'FF' }]);
    const list = matchesForItem(item({}), built, 'price');
    expect(list.map((m) => m.product.id)).toEqual(['PR-TEST-0001', 'PR-TEST-0002']);
  });

  it('routes an item to each of its chosen stores and keeps one row per store (S12)', () => {
    const products = catalogue.products.filter((p) => p.category === 'footwear.running-shoes');
    const [a, b] = [products[0], products.find((p) => p.storeId !== products[0]?.storeId)];
    if (a === undefined || b === undefined) throw new Error('need two shoe stores');
    const { stops, unrouted } = stopsFromChoices([shoes], { [shoes.id]: [a.id, b.id] }, catalogue);
    expect(unrouted).toEqual([]);
    expect(stops.map((s) => s.storeId)).toEqual([a.storeId, b.storeId]);
    expect(stops.every((s) => s.itemIds.length === 1 && s.itemIds[0] === shoes.id)).toBe(true);
  });

  it('changes the order when the brand preference changes', () => {
    const adidasFirst = matchesForItem(item({ ...shoes, brands: ['Puma'] }), catalogue, 'best');
    expect(adidasFirst[0]?.product.brand).toBe('Puma');
    expect(adidasFirst[0]?.product.id).not.toBe(ordered[0]?.product.id);
  });

  it('prefers products that match a requested attribute', () => {
    const list = matchesForItem(item({ ...shoes, brands: [], budgetRupees: undefined, attributes: { colour: 'blue' } }), catalogue, 'best');
    const firstNonMatch = list.findIndex((m) => m.matchedAttributes.length === 0);
    if (firstNonMatch !== -1) {
      expect(list.slice(0, firstNonMatch).every((m) => m.matchedAttributes.includes('colour'))).toBe(true);
    }
  });

  it('gives the shirt and gift items products and a reason', () => {
    for (const entry of [shirt, gift]) {
      const list = matchesForItem(entry, catalogue, 'best');
      expect(list.length).toBeGreaterThan(0);
      expect(list.every((m) => m.reason.length > 0 && m.grades.length > 0)).toBe(true);
    }
  });
});

describe('explanations', () => {
  it('names only facts the shopper asked for', () => {
    const [first] = matchesForItem(shoes, catalogue, 'best');
    expect(first?.reason).toContain('Matches running shoes.');
    expect(first?.reason).toContain('was requested');
    expect(first?.reason).toContain('within your ₹4,000 budget');
  });

  it('omits brand and budget clauses when not requested', () => {
    const match = matchesForItem(item({}), buildCatalogue([product({})], [{ id: 'ST-FF-001', name: 'Nike', floor: 'FF' }]), 'best')[0];
    expect(match?.reason).toBe('Matches running shoes.');
  });

  it('explains a different brand and an over-budget price', () => {
    const built = buildCatalogue([product({ brand: 'Puma', priceInr: 4500 })], [{ id: 'ST-FF-001', name: 'Nike', floor: 'FF' }]);
    const match = matchesForItem(item({ brands: ['Nike', 'Adidas'], budgetRupees: 4000 }), built, 'best')[0];
    expect(match?.reason).toContain('Brand is Puma, not Nike or Adidas.');
    expect(match?.reason).toContain('₹500 over your ₹4,000 budget');
  });
});

describe('stopsFromChoices', () => {
  const small: Catalogue = buildCatalogue(
    [
      product({ id: 'PR-TEST-0001', storeId: 'ST-FF-001' }),
      product({ id: 'PR-TEST-0002', storeId: 'ST-FF-001', category: 'apparel.formal-shirts' }),
      product({ id: 'PR-TEST-0003', storeId: 'ST-FF-002', floor: 'FF' }),
    ],
    [
      { id: 'ST-FF-001', name: 'Nike', floor: 'FF' },
      { id: 'ST-FF-002', name: 'Adidas', floor: 'FF' },
    ],
  );
  const list = [item({ id: 'item-1', name: 'Shoes' }), item({ id: 'item-2', name: 'Shirt' }), item({ id: 'item-3', name: 'Gift' })];

  it('merges items chosen from the same store into one stop, in order of first appearance', () => {
    const { stops, unrouted } = stopsFromChoices(list, { 'item-1': ['PR-TEST-0001'], 'item-2': ['PR-TEST-0002'], 'item-3': ['PR-TEST-0003'] }, small);
    expect(stops.map((s) => s.storeId)).toEqual(['ST-FF-001', 'ST-FF-002']);
    expect(stops[0]?.itemIds).toEqual(['item-1', 'item-2']);
    expect(stops[0]?.productIds).toEqual(['PR-TEST-0001', 'PR-TEST-0002']);
    expect(unrouted).toEqual([]);
  });

  it('lists unchosen items and ignores stale ids', () => {
    const { stops, unrouted } = stopsFromChoices(list, { 'item-1': ['PR-TEST-0001'], 'item-2': ['PR-GONE-0001'], 'item-9': ['PR-TEST-0003'] }, small);
    expect(stops).toHaveLength(1);
    expect(unrouted.map((i) => i.id)).toEqual(['item-2', 'item-3']);
  });

  it('names the other items that share a store', () => {
    const chosen = { 'item-1': ['PR-TEST-0001'], 'item-2': ['PR-TEST-0002'] };
    expect(sharedStoreItemNames(list, chosen, small, 'item-1')).toEqual(['Shirt']);
    expect(sharedStoreItemNames(list, chosen, small, 'item-3')).toEqual([]);
  });
});

describe('real data integrity', () => {
  const ids = new Set(catalogue.products.map((p) => p.id));
  const storeIds = new Set(stores.stores.map((s) => s.id));

  it('uses only taxonomy categories for the demo items', () => {
    const known = new Set(categories.categories.map((c) => c.id));
    for (const entry of createDemoItems()) expect(known.has(entry.category)).toBe(true);
  });

  it('every demo scenario store exists, and every product joins to a real store', () => {
    for (const scenario of scenarios.scenarios) {
      const withStores = scenario as { storeIds?: string[] };
      for (const id of withStores.storeIds ?? []) expect(storeIds.has(id)).toBe(true);
    }
    for (const entry of catalogue.products) {
      expect(ids.has(entry.id)).toBe(true);
      expect(catalogue.stores.has(entry.storeId)).toBe(true);
    }
  });

  it('every tile for the demo list comes from the catalogue', () => {
    for (const entry of createDemoItems()) {
      for (const match of matchesForItem(entry, catalogue, 'best')) {
        expect(ids.has(match.product.id)).toBe(true);
        expect(match.store.id).toBe(match.product.storeId);
      }
    }
  });

  it('matching 20 items stays fast', () => {
    const many = Array.from({ length: 20 }, (_, index) => ({ ...shoes, id: `item-${String(index + 1)}` }));
    const start = performance.now();
    for (const entry of many) matchesForItem(entry, catalogue, 'best');
    expect(performance.now() - start).toBeLessThan(200);
  });
});
