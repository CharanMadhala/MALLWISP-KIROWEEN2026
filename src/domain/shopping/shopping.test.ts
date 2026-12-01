import { describe, expect, it } from 'vitest';
import categories from '../../../data/mall/hollow-moon/categories.json';
import { createDemoItems, DEMO_PROMPT, isDemoPrompt } from './demo';
import { parseBrands, parseBudget } from './normalise';
import { nextItemId } from './types';

describe('parseBudget', () => {
  it.each([
    ['', undefined],
    ['   ', undefined],
    ['4000', 4000],
    ['4,000', 4000],
    ['₹4,000', 4000],
    ['Rs. 2,500', 2500],
    ['10000000', 10_000_000],
  ])('accepts %j', (text, value) => {
    expect(parseBudget(text)).toEqual({ ok: true, value });
  });

  it.each(['four k', '0', '-5', '4.5', '10000001', '4,,0', 'abc 4', '99999999999999999999'])('rejects %j', (text) => {
    expect(parseBudget(text)).toEqual({ ok: false });
  });
});

describe('isDemoPrompt', () => {
  it('matches the demo prompt ignoring case, spacing and final punctuation', () => {
    expect(isDemoPrompt(DEMO_PROMPT)).toBe(true);
    expect(isDemoPrompt(`  ${DEMO_PROMPT.toUpperCase().replace(/\.$/, '')}  `)).toBe(true);
    expect(isDemoPrompt(DEMO_PROMPT.replace(/ /g, '   '))).toBe(true);
  });

  it('rejects other text', () => {
    expect(isDemoPrompt('I need running shoes')).toBe(false);
    expect(isDemoPrompt('')).toBe(false);
  });
});

describe('parseBrands', () => {
  it('splits on commas, semicolons and "or", trims and caps', () => {
    expect(parseBrands('Nike, Adidas')).toEqual(['Nike', 'Adidas']);
    expect(parseBrands('Nike or Adidas;Puma')).toEqual(['Nike', 'Adidas', 'Puma']);
    expect(parseBrands('  ,, ')).toEqual([]);
    expect(parseBrands(Array.from({ length: 15 }, (_, i) => `B${String(i)}`).join(','))).toHaveLength(10);
  });
});

describe('nextItemId', () => {
  it('returns the next unused number', () => {
    expect(nextItemId([])).toBe('item-1');
    expect(nextItemId(createDemoItems())).toBe('item-4');
  });
});

describe('demo items', () => {
  const items = createDemoItems();

  it('use categories and attribute values that exist in categories.json', () => {
    const byId = new Map(categories.categories.map((c) => [c.id, c]));
    for (const item of items) {
      const category = byId.get(item.category);
      expect(category, item.category).toBeDefined();
      for (const [key, value] of Object.entries(item.attributes)) {
        const allowed = (category?.attributes as Record<string, string[]> | undefined)?.[key];
        expect(allowed, `${item.category}.${key}`).toContain(value);
      }
    }
  });
});
