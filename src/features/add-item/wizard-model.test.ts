import { describe, expect, it } from 'vitest';
import products from '../../../data/mall/hollow-moon/products.json';
import type { CatalogueProduct } from '../../domain/discovery';
import { brandsFor, matchCount, priceBands, toResult, wizardGroups } from './wizard-model';

const all = products.products as unknown as CatalogueProduct[];

describe('add-item wizard model (S12)', () => {
  it('offers only groups and categories the catalogue has', () => {
    const groups = wizardGroups(all);
    const categories = groups.flatMap((g) => g.categories.map((c) => c.id));
    expect(new Set(categories)).toEqual(new Set(all.map((p) => p.category)));
    expect(groups.find((g) => g.id === 'footwear')?.label).toBe('Footwear');
  });

  it('lists the real brands of a category, A to Z', () => {
    const brands = brandsFor(all, 'footwear.running-shoes');
    expect(brands).toContain('Nike');
    expect(brands).toContain('Adidas');
    expect(brands).toEqual([...brands].sort((a, b) => a.localeCompare(b, 'en')));
  });

  it('builds rising price bands that each match at least one product, then Any price', () => {
    const bands = priceBands(all, 'footwear.running-shoes', ['Nike']);
    expect(bands.at(-1)).toEqual({ maxRupees: undefined, label: 'Any price' });
    const caps = bands.slice(0, -1).map((b) => b.maxRupees ?? 0);
    expect(caps).toEqual([...caps].sort((a, b) => a - b));
    for (const cap of caps) expect(matchCount(all, 'footwear.running-shoes', ['Nike'], cap)).toBeGreaterThan(0);
  });

  it('turns the choice into a list entry', () => {
    expect(toResult('footwear.running-shoes', ['Nike'], 4000)).toEqual({
      name: 'Running shoes',
      category: 'footwear.running-shoes',
      brands: ['Nike'],
      budgetRupees: 4000,
    });
    expect(toResult('gifts.birthday', [], undefined)).toEqual({ name: 'Birthday', category: 'gifts.birthday', brands: [] });
  });
});
