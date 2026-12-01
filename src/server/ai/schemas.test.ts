import { describe, expect, it } from 'vitest';

import { buildExtractionSchema, buildLocationSchema } from './schemas';
import { loadTaxonomyFixture } from './test-support/fixtures';
import { parseTaxonomy } from './taxonomy';

const mini = loadTaxonomyFixture('taxonomy-mini');
const alt = loadTaxonomyFixture('taxonomy-alt');

const shoes = {
  name: 'Running shoes',
  category: 'footwear.running-shoes',
  subcategory: 'road',
  brands: ['Nike'],
  budgetRupees: 4000,
  attributes: { gender: 'men' },
  clarifications: [],
};

function extraction(item: object) {
  return { items: [item], unsupported: [] };
}

describe('extraction schema from taxonomy-mini', () => {
  const { zod } = buildExtractionSchema(mini);

  it('accepts a valid item', () => {
    expect(zod.safeParse(extraction(shoes)).success).toBe(true);
  });

  it('accepts the unsupported category with no attributes', () => {
    const item = { name: 'Unicorn saddle', category: 'unsupported', brands: [], attributes: {}, clarifications: [] };
    expect(zod.safeParse({ items: [item], unsupported: ['unicorn saddle'] }).success).toBe(true);
  });

  it('rejects an unknown category', () => {
    expect(zod.safeParse(extraction({ ...shoes, category: 'footwear.sandals' })).success).toBe(false);
  });

  it('rejects an unknown subcategory', () => {
    expect(zod.safeParse(extraction({ ...shoes, subcategory: 'beach' })).success).toBe(false);
  });

  it('rejects an attribute key that the category does not allow', () => {
    expect(zod.safeParse(extraction({ ...shoes, attributes: { fit: 'slim' } })).success).toBe(false);
  });

  it('rejects an attribute value that the category does not allow', () => {
    expect(zod.safeParse(extraction({ ...shoes, attributes: { gender: 'robot' } })).success).toBe(false);
  });

  it('rejects an attribute that is valid only for another category', () => {
    const shirt = { name: 'Shirt', category: 'apparel.formal-shirts', brands: [], attributes: { gender: 'men' }, clarifications: [] };
    expect(zod.safeParse(extraction(shirt)).success).toBe(false);
  });

  it('rejects a subcategory for a category that has none', () => {
    const gift = { name: 'Gift', category: 'gifts.birthday', subcategory: 'x', brands: [], attributes: {}, clarifications: [] };
    expect(zod.safeParse(extraction(gift)).success).toBe(false);
  });

  it('rejects extra fields, bad budgets and missing fields', () => {
    expect(zod.safeParse(extraction({ ...shoes, price: 1 })).success).toBe(false);
    expect(zod.safeParse(extraction({ ...shoes, budgetRupees: -5 })).success).toBe(false);
    expect(zod.safeParse(extraction({ ...shoes, budgetRupees: '4000' })).success).toBe(false);
    expect(zod.safeParse({ items: [shoes] }).success).toBe(false);
  });

  it('produces a JSON schema with the category enum', () => {
    const json = JSON.stringify(buildExtractionSchema(mini).json);
    expect(json).toContain('footwear.running-shoes');
    expect(json).toContain('unsupported');
    expect(json).not.toContain('decor.idols');
  });
});

describe('extraction schema from taxonomy-alt', () => {
  const { zod } = buildExtractionSchema(alt);

  it('accepts its own categories and rejects the other taxonomy', () => {
    const idol = { name: 'Ganesha idol', category: 'decor.idols', subcategory: 'ganesha', brands: [], attributes: { material: 'marble' }, clarifications: [] };
    expect(zod.safeParse(extraction(idol)).success).toBe(true);
    expect(zod.safeParse(extraction(shoes)).success).toBe(false);
  });
});

describe('location schema', () => {
  const { zod } = buildLocationSchema(['LM-UGF-LIFT-01', 'LM-UGF-LIFT-02']);

  it('accepts ids from the candidate set', () => {
    expect(zod.safeParse({ candidates: [{ id: 'LM-UGF-LIFT-01', confidence: 'probable' }], question: 'Which lift?' }).success).toBe(true);
    expect(zod.safeParse({ candidates: [] }).success).toBe(true);
  });

  it('rejects an id outside the candidate set', () => {
    expect(zod.safeParse({ candidates: [{ id: 'LM-FF-LIFT-01', confidence: 'exact' }] }).success).toBe(false);
  });

  it('rejects an unknown confidence and extra fields', () => {
    expect(zod.safeParse({ candidates: [{ id: 'LM-UGF-LIFT-01', confidence: 'sure' }] }).success).toBe(false);
    expect(zod.safeParse({ candidates: [], coordinates: [1, 2] }).success).toBe(false);
  });

  it('throws at build time for an empty candidate set', () => {
    expect(() => buildLocationSchema([])).toThrow();
  });
});

describe('taxonomy parsing', () => {
  it('rejects duplicate ids, the reserved id and unsafe attribute keys', () => {
    const dup = { categories: [{ id: 'a.b' }, { id: 'a.b' }] };
    expect(parseTaxonomy(dup).ok).toBe(false);
    expect(parseTaxonomy({ categories: [{ id: 'unsupported' }] }).ok).toBe(false);
    expect(parseTaxonomy({ categories: [{ id: 'a.b', attributes: { __proto__x: ['v'] } }] }).ok).toBe(false);
    expect(parseTaxonomy({ categories: [] }).ok).toBe(false);
  });
});
