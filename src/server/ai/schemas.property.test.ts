import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { buildExtractionSchema } from './schemas';
import type { Taxonomy } from './taxonomy';
import { parseTaxonomy } from './taxonomy';

const word = fc.stringMatching(/^[a-z][a-z0-9 -]{0,11}$/);
const idArb = fc.stringMatching(/^[a-z][a-z0-9.-]{0,15}$/).filter((id) => id !== 'unsupported');
const keyArb = fc.stringMatching(/^[a-z][a-zA-Z0-9_]{0,8}$/);

const categoryArb = fc.record({
  id: idArb,
  subcategories: fc.uniqueArray(word, { maxLength: 3 }),
  attributes: fc.dictionary(keyArb, fc.uniqueArray(word, { minLength: 1, maxLength: 4 }), { maxKeys: 3 }),
  aliases: fc.constant([]),
});

const taxonomyArb = fc
  .uniqueArray(categoryArb, { minLength: 1, maxLength: 4, selector: (c) => c.id })
  .map((categories) => ({ categories }));

// A candidate item is built from the taxonomy but, for each field, may use a value that is NOT allowed.
const pick = (n: number, seed: number): number => (n === 0 ? 0 : seed % n);

const itemSeedArb = fc.record({
  categorySeed: fc.nat(),
  wrongCategory: fc.boolean(),
  wrongCategoryText: word,
  subSeed: fc.nat(),
  wrongSub: fc.boolean(),
  subText: word,
  attrs: fc.array(fc.record({ keySeed: fc.nat(), wrongKey: fc.boolean(), keyText: keyArb, valSeed: fc.nat(), wrongVal: fc.boolean(), valText: word }), { maxLength: 3 }),
});

describe('extraction schema property', () => {
  it('every value the generated schema accepts is an allowed taxonomy value', () => {
    let accepted = 0;
    let rejected = 0;
    fc.assert(
      fc.property(taxonomyArb, fc.array(itemSeedArb, { minLength: 1, maxLength: 4 }), (rawTaxonomy, seeds) => {
        const parsed = parseTaxonomy(rawTaxonomy);
        fc.pre(parsed.ok);
        const taxonomy: Taxonomy = parsed.ok ? parsed.taxonomy : rawTaxonomy as unknown as Taxonomy;
        const schema = buildExtractionSchema(taxonomy);
        const items = seeds.map((seed) => {
          const category = taxonomy.categories[pick(taxonomy.categories.length, seed.categorySeed)];
          const categoryId = seed.wrongCategory || category === undefined ? seed.wrongCategoryText : category.id;
          const keys = Object.keys(category?.attributes ?? {});
          const attributes: Record<string, string> = {};
          for (const a of seed.attrs) {
            const key = a.wrongKey || keys.length === 0 ? a.keyText : (keys[pick(keys.length, a.keySeed)] ?? a.keyText);
            const values = category?.attributes[key] ?? [];
            attributes[key] = a.wrongVal || values.length === 0 ? a.valText : (values[pick(values.length, a.valSeed)] ?? a.valText);
          }
          const subs = category?.subcategories ?? [];
          const sub = seed.wrongSub || subs.length === 0 ? seed.subText : (subs[pick(subs.length, seed.subSeed)] ?? seed.subText);
          return { name: 'item', category: categoryId, ...(seed.subSeed % 2 === 0 ? { subcategory: sub } : {}), brands: [], attributes, clarifications: [] };
        });
        const result = schema.zod.safeParse({ items, unsupported: [] });
        if (!result.success) {
          rejected += 1;
          return;
        }
        accepted += 1;
        for (const item of result.data.items) {
          if (item.category === 'unsupported') continue;
          const category = taxonomy.categories.find((c) => c.id === item.category);
          expect(category).toBeDefined();
          if (item.subcategory !== undefined) expect(category?.subcategories).toContain(item.subcategory);
          for (const [key, value] of Object.entries(item.attributes)) {
            if (value === undefined) continue;
            expect(Object.keys(category?.attributes ?? {})).toContain(key);
            expect(category?.attributes[key]).toContain(value);
          }
        }
      }),
      { numRuns: 300 },
    );
    // Not vacuous: both outcomes happened.
    expect(accepted).toBeGreaterThan(0);
    expect(rejected).toBeGreaterThan(0);
  });
});
