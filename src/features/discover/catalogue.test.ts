import { describe, expect, it } from 'vitest';
import products from '../../../data/mall/hollow-moon/products.json';
import stores from '../../../data/mall/hollow-moon/stores.json';
import { loadCatalogue, readCatalogue } from './catalogue';

describe('readCatalogue', () => {
  it('validates and joins the real files', async () => {
    const catalogue = await readCatalogue(() => Promise.resolve({ products, stores }));
    expect(catalogue.products).toHaveLength(products.products.length);
    expect(catalogue.stores.size).toBe(stores.stores.length);
  });

  it('drops a product whose store is missing', async () => {
    const first = products.products[0];
    const broken = { products: [...products.products.slice(0, 2), { ...first, id: 'PR-SHOE-9999', storeId: 'ST-NOPE-001' }] };
    const catalogue = await readCatalogue(() => Promise.resolve({ products: broken, stores }));
    expect(catalogue.products.map((p) => p.id)).not.toContain('PR-SHOE-9999');
    expect(catalogue.products).toHaveLength(2);
  });

  it.each([
    ['a missing products list', { products: {}, stores }],
    ['an empty products list', { products: { products: [] }, stores }],
    ['a product without a price', { products: { products: [{ ...products.products[0], priceInr: 'free' }] }, stores }],
    ['a bad product id', { products: { products: [{ ...products.products[0], id: 'x' }] }, stores }],
    ['no stores', { products, stores: { stores: [] } }],
    ['text instead of data', { products: 'oops', stores: null }],
  ])('rejects %s', async (_name, raw) => {
    await expect(readCatalogue(() => Promise.resolve(raw))).rejects.toThrow();
  });

  it('rejects when reading fails', async () => {
    await expect(readCatalogue(() => Promise.reject(new Error('offline')))).rejects.toThrow('offline');
  });
});

describe('loadCatalogue', () => {
  it('loads the bundled catalogue once and returns the same promise', async () => {
    const first = loadCatalogue();
    expect(loadCatalogue()).toBe(first);
    const catalogue = await first;
    expect(catalogue.products.length).toBeGreaterThan(100);
  });
});
