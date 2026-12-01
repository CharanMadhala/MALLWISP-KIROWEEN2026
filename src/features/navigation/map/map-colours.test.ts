/// <reference types="node" />
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { contrastRatio } from '../../../ui/contrast';
import {
  CATEGORY_COLOURS,
  MAP_COLOURS,
  MAP_DESATURATE,
  MAP_FADED_OPACITY,
  MAP_VOID_OPACITY,
  categoryColour,
  desaturate,
  mixColours,
  shopFloorColour,
} from './map-colours';

const css = readFileSync(new URL('../../../ui/tokens.css', import.meta.url), 'utf8');
const token = (name: string): string | undefined => new RegExp(`--${name}:\\s*([^;]+);`).exec(css)?.[1]?.trim();

describe('map-colours mirrors tokens.css', () => {
  it.each([
    ['map-bg', MAP_COLOURS.bg],
    ['map-corridor', MAP_COLOURS.corridor],
    ['map-shop-floor', MAP_COLOURS.shopFloor],
    ['map-atrium', MAP_COLOURS.atrium],
    ['map-wall', MAP_COLOURS.wall],
    ['map-wall-line', MAP_COLOURS.wallLine],
    ['map-void', MAP_COLOURS.void],
    ['map-selected', MAP_COLOURS.selected],
    ['map-route', MAP_COLOURS.route],
    ['ink', MAP_COLOURS.ink],
    ['error', MAP_COLOURS.error],
    ['bix-violet', MAP_COLOURS.bixViolet],
  ])('%s', (name, value) => {
    expect(token(name)?.toUpperCase()).toBe(value);
  });

  it('opacity values', () => {
    expect(Number(token('map-void-opacity'))).toBe(MAP_VOID_OPACITY);
    expect(Number(token('map-faded-opacity'))).toBe(MAP_FADED_OPACITY);
    expect(Number(token('map-desaturate'))).toBe(MAP_DESATURATE);
  });

  it('category colours', () => {
    expect(token('cat-fashion')?.toUpperCase()).toBe(CATEGORY_COLOURS.fashion);
    expect(token('cat-footwear')?.toUpperCase()).toBe(CATEGORY_COLOURS.footwear);
    expect(token('cat-beauty')?.toUpperCase()).toBe(CATEGORY_COLOURS.beauty);
    expect(token('cat-electronics')?.toUpperCase()).toBe(CATEGORY_COLOURS.electronics);
    expect(token('cat-home')?.toUpperCase()).toBe(CATEGORY_COLOURS.home);
    expect(token('cat-food')?.toUpperCase()).toBe(CATEGORY_COLOURS.food);
    expect(token('cat-entertainment')?.toUpperCase()).toBe(CATEGORY_COLOURS.entertainment);
    expect(token('cat-services')?.toUpperCase()).toBe(CATEGORY_COLOURS.services);
  });
});

describe('colour helpers', () => {
  it('maps every category group to a palette colour', () => {
    for (const g of ['fashion', 'footwear-sports', 'accessories-jewellery', 'beauty', 'electronics', 'home-gifts', 'books-stationery', 'toys-entertainment', 'supermarket', 'food-beverage', 'services', 'cinema']) {
      expect(categoryColour(g)).toBeDefined();
    }
    expect(categoryColour('nonsense')).toBeUndefined();
  });

  it('mixes and desaturates', () => {
    expect(mixColours('#000000', '#FFFFFF', 0.5)).toBe('#808080');
    expect(mixColours('#102030', '#FFFFFF', 0)).toBe('#102030');
    expect(desaturate('#FF0000', 1)).toBe('#363636');
    expect(desaturate('#808080', 0.7)).toBe('#808080');
  });

  it('muted shop floors are greyer than normal ones', () => {
    const spread = (hex: string) => {
      const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
      return Math.max(...v) - Math.min(...v);
    };
    expect(spread(shopFloorColour('footwear-sports', true))).toBeLessThan(spread(shopFloorColour('footwear-sports', false)));
    expect(shopFloorColour(undefined, false)).toBe(MAP_COLOURS.shopFloor);
  });

  it('store label text (ink) on every category colour is at least 4.5:1', () => {
    for (const hex of Object.values(CATEGORY_COLOURS)) {
      expect(contrastRatio(MAP_COLOURS.ink, hex)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('ink on the shop floor and white wall pill text is legible', () => {
    expect(contrastRatio(MAP_COLOURS.ink, MAP_COLOURS.shopFloor)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(MAP_COLOURS.ink, MAP_COLOURS.route)).toBeGreaterThanOrEqual(4.5);
  });
});
