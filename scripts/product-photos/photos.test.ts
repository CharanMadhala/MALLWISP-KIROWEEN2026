import { describe, expect, it } from 'vitest';
import { rankCandidates, rejectReason, relevanceScore } from './pick.ts';
import type { OpenverseResult } from './pick.ts';
import { genericName, queriesFor, relevanceWords } from './query.ts';

const shoe = { id: 'PR-SHOE-0001', name: 'Nike Revolution 7', brand: 'Nike', category: 'footwear.running-shoes', subcategory: 'road', attributes: { colour: 'black', material: 'mesh' } };
const candle = { id: 'PR-GIFT-0002', name: 'Giftwala Scented Candle Trio', brand: 'Giftwala', category: 'gifts.birthday', attributes: {} };

const result = (over: Partial<OpenverseResult>): OpenverseResult => ({ id: 'a', url: 'https://example.org/a.jpg', license: 'by', width: 800, height: 800, title: 'running shoe', tags: [], ...over });
const options = { brandWords: ['Nike', 'Adidas'], used: new Set<string>() };

describe('product photo queries', () => {
  it('never use the brand or the model name', () => {
    for (const q of queriesFor(shoe)) {
      expect(q).not.toMatch(/nike|revolution/i);
    }
    expect(queriesFor(shoe)[0]).toBe('black running shoes');
  });

  it('use the generic product name where it describes the product', () => {
    expect(genericName(candle)).toBe('scented candle');
    expect(queriesFor(candle)[0]).toBe('scented candle');
    expect(relevanceWords(candle).required).toContain('candle');
  });
});

describe('product photo picking', () => {
  it('rejects disallowed licences, small, used, logo and brand photos', () => {
    expect(rejectReason(result({ license: 'by-sa' }), options)).toMatch(/licence/);
    expect(rejectReason(result({ license: 'by-nc' }), options)).toMatch(/licence/);
    expect(rejectReason(result({ width: 200 }), options)).toBe('too small');
    expect(rejectReason(result({ id: 'x' }), { ...options, used: new Set(['x']) })).toBe('already used');
    expect(rejectReason(result({ title: 'Nike logo shoe' }), options)).toBeDefined();
    expect(rejectReason(result({ title: 'my adidas trainers' }), options)).toMatch(/brand/);
    expect(rejectReason(result({ license: 'cc0' }), options)).toBeUndefined();
  });

  it('needs the product type in the title or tags, and prefers the colour', () => {
    const rel = { ...relevanceWords(shoe), colour: 'black', material: 'mesh' };
    expect(relevanceScore(result({ title: 'sunset over the sea' }), rel)).toBe(-1);
    expect(relevanceScore(result({ title: 'black running shoe' }), rel)).toBe(3);
    const ranked = rankCandidates([[result({ id: 'plain', title: 'running shoe' }), result({ id: 'black', title: 'black sneaker' }), result({ id: 'sky', title: 'sky' })]], options, rel);
    expect(ranked.map((r) => r.id)).toEqual(['black', 'plain']);
  });

  it('a T-shirt is not a formal shirt', () => {
    const shirt = { id: 'PR-SHIRT-0001', name: 'Van Heusen Pinpoint Oxford Shirt', brand: 'Van Heusen', category: 'apparel.formal-shirts', attributes: { colour: 'white' } };
    expect(relevanceScore(result({ title: 'white t-shirt' }), relevanceWords(shirt))).toBe(-1);
    expect(relevanceScore(result({ title: 'white dress shirt' }), relevanceWords(shirt))).toBeGreaterThan(0);
  });
});
