import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import stores from '../../../data/mall/hollow-moon/stores.json';
import { CATEGORY_GROUPS, fitFontSize, hash32, mix, pick, splitName, stickerCategory, storeVariety, varietyKey } from './sticker-model';

const all = stores.stores as { id: string; name: string; categoryGroup: string }[];

describe('hash and variety', () => {
  it('hash32 is stable and spreads ids', () => {
    expect(hash32('ST-FF-001')).toBe(hash32('ST-FF-001'));
    expect(hash32('ST-FF-001')).not.toBe(hash32('ST-FF-002'));
    expect(hash32('')).toBe(0x811c9dc5);
  });
  it('pick stays inside [0, n) for every store and salt', () => {
    for (const s of all) for (let salt = 0; salt < 25; salt += 1) {
      const p = pick(hash32(s.id), salt, 7);
      expect(p).toBeGreaterThanOrEqual(0);
      expect(p).toBeLessThan(7);
    }
  });
  it('the same store always gets the same look', () => {
    for (const s of all) expect(storeVariety(s.id)).toEqual(storeVariety(s.id));
  });
  it('66 stores do not look identical: nearly every store has its own trait combination', () => {
    const keys = new Set(all.map((s) => varietyKey(storeVariety(s.id))));
    expect(all).toHaveLength(66);
    expect(keys.size).toBeGreaterThanOrEqual(60);
  });
  it('every trait value is used by several stores', () => {
    const v = all.map((s) => storeVariety(s.id));
    expect(new Set(v.map((x) => x.sign)).size).toBe(5);
    expect(new Set(v.map((x) => x.prop)).size).toBe(6);
    expect(new Set(v.map((x) => x.lights)).size).toBe(4);
    expect(new Set(v.map((x) => x.door)).size).toBe(3);
  });
});

describe('category mapping', () => {
  it('maps every categoryGroup in stores.json', () => {
    for (const s of all) expect(CATEGORY_GROUPS[s.categoryGroup], s.categoryGroup).toBeDefined();
    expect(new Set(all.map((s) => s.categoryGroup)).size).toBe(12);
  });
  it('uses colours that equal the tokens in tokens.css', () => {
    const css = readFileSync('src/ui/tokens.css', 'utf8');
    for (const info of Object.values(CATEGORY_GROUPS)) {
      const m = new RegExp(`${info.token}:\\s*(#[0-9A-Fa-f]{6})`).exec(css);
      expect(m?.[1]?.toUpperCase(), info.token).toBe(info.colour.toUpperCase());
    }
  });
  it('falls back for an unknown group', () => {
    expect(stickerCategory('nope').display).toBe('glasses');
    expect(stickerCategory(undefined).colour).toBe('#9ED2C6');
  });
  it('mixes colours', () => {
    expect(mix('#000000', '#FFFFFF', 0.5)).toBe('#808080');
  });
});

describe('name layout (readability)', () => {
  it('keeps short names on one line and splits long ones into two balanced lines', () => {
    expect(splitName('Glow Lab', 14)).toEqual(['Glow Lab']);
    const lines = splitName('Hearth & Home Centre', 14);
    expect(lines).toHaveLength(2);
    expect(lines.join(' ')).toBe('Hearth & Home Centre');
  });
  it('never returns more than two lines for any store name, and never drops words', () => {
    for (const s of all) {
      const lines = splitName(s.name, 14);
      expect(lines.length).toBeLessThanOrEqual(2);
      expect(lines.join(' ')).toBe(s.name);
    }
  });
  it('fits font size between the minimum and maximum', () => {
    expect(fitFontSize(['A'], 80, 12, 5)).toBe(12);
    expect(fitFontSize(['A very long store name here'], 40, 12, 5)).toBe(5);
  });
});
