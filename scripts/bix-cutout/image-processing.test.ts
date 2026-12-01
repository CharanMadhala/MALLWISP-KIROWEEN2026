import { describe, expect, it } from 'vitest';

import { BudgetError, encodeWebp, resolveWidths } from './export.ts';
import {
  cleanEdges,
  createImage,
  eraseShapes,
  filterComponents,
  patchRect,
  removeBackground,
  sampleBackground,
  trim,
  type Rgba,
} from './remove-background.ts';

const WHITE = [255, 255, 255, 255] as const;
const DARK = [60, 40, 110] as const;

function alphaAt(img: Rgba, x: number, y: number): number {
  return img.data[(y * img.width + x) * 4 + 3] ?? -1;
}

function rgbAt(img: Rgba, x: number, y: number): number[] {
  const p = (y * img.width + x) * 4;
  return [img.data[p] ?? 0, img.data[p + 1] ?? 0, img.data[p + 2] ?? 0];
}

function set(img: Rgba, x: number, y: number, rgb: readonly number[]): void {
  const p = (y * img.width + x) * 4;
  img.data[p] = rgb[0] ?? 0;
  img.data[p + 1] = rgb[1] ?? 0;
  img.data[p + 2] = rgb[2] ?? 0;
  img.data[p + 3] = 255;
}

function disc(img: Rgba, cx: number, cy: number, r: number, rgb: readonly number[]): void {
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) set(img, x, y, rgb);
    }
  }
}

const MATTE = { tLow: 12, tHigh: 40 };

describe('removeBackground', () => {
  it('makes the border background transparent and keeps the subject and an enclosed white spot', () => {
    const img = createImage(40, 40, WHITE);
    disc(img, 20, 20, 12, DARK);
    for (let y = 19; y <= 21; y++) for (let x = 19; x <= 21; x++) set(img, x, y, [255, 255, 255]);
    removeBackground(img, sampleBackground(img), MATTE);
    expect(alphaAt(img, 0, 0)).toBe(0);
    expect(alphaAt(img, 39, 39)).toBe(0);
    expect(alphaAt(img, 20, 12)).toBe(255);
    expect(alphaAt(img, 20, 20)).toBe(255); // enclosed highlight survives
  });

  it('gives soft edges intermediate alpha and no white halo', () => {
    const img = createImage(100, 10, WHITE);
    for (let y = 0; y < 10; y++) {
      for (let x = 70; x < 100; x++) set(img, x, y, DARK);
      set(img, 69, y, [232, 228, 240]); // a faint blend pixel between background and subject
    }
    removeBackground(img, sampleBackground(img), MATTE);
    const edge = alphaAt(img, 69, 5);
    expect(edge).toBeGreaterThan(0);
    expect(edge).toBeLessThan(255);
    const [r, g, b] = rgbAt(img, 69, 5);
    expect([r, g, b]).toEqual([...DARK]); // colour taken from the solid neighbours, not white
  });

  it('opens a hole through a seed when the border fill cannot reach it', () => {
    const img = createImage(40, 40, WHITE);
    disc(img, 20, 20, 15, DARK);
    for (let y = 18; y <= 22; y++) for (let x = 18; x <= 22; x++) set(img, x, y, [255, 255, 255]);
    removeBackground(img, sampleBackground(img), { ...MATTE, seeds: [{ x: 20, y: 20 }] });
    expect(alphaAt(img, 20, 20)).toBe(0);
  });
});

describe('holes and edge cleaning', () => {
  it('opens a large enclosed background-coloured area but keeps a small highlight', () => {
    const img = createImage(60, 60, WHITE);
    disc(img, 30, 30, 25, DARK);
    for (let y = 20; y < 30; y++) for (let x = 20; x < 30; x++) set(img, x, y, [255, 255, 255]); // 100 px lens
    for (let y = 40; y < 42; y++) for (let x = 40; x < 42; x++) set(img, x, y, [255, 255, 255]); // 4 px highlight
    removeBackground(img, sampleBackground(img), { ...MATTE, holes: { maxDist: 14, minArea: 40 } });
    expect(alphaAt(img, 25, 25)).toBe(0);
    expect(alphaAt(img, 40, 40)).toBe(255);
  });

  it('replaces a pale rim on the outer pixels with the interior colour', () => {
    const img = createImage(40, 40, [0, 0, 0, 0]);
    for (let y = 10; y < 30; y++) for (let x = 10; x < 30; x++) set(img, x, y, DARK);
    for (let i = 10; i < 30; i++) set(img, i, 10, [240, 240, 250]); // pale top row
    cleanEdges(img, 1);
    expect(rgbAt(img, 20, 10)).toEqual([...DARK]);
    expect(alphaAt(img, 20, 10)).toBe(255);
  });
});

describe('eraseShapes and patchRect', () => {
  it('erases a rectangle and an ellipse with the background colour', () => {
    const img = createImage(30, 30, WHITE);
    disc(img, 15, 15, 14, DARK);
    eraseShapes(img, [{ shape: 'rect', x: 0, y: 0, w: 10, h: 10 }, { shape: 'ellipse', x: 10, y: 10, w: 10, h: 10 }], [255, 255, 255]);
    expect(rgbAt(img, 2, 2)).toEqual([255, 255, 255]);
    expect(rgbAt(img, 15, 15)).toEqual([255, 255, 255]);
    expect(rgbAt(img, 10, 10)).toEqual([60, 40, 110]); // outside the ellipse corner
  });

  it('patches a dark square on a grey tablet with the surrounding grey', () => {
    const img = createImage(30, 30, [120, 120, 125, 255]);
    for (let y = 12; y < 17; y++) for (let x = 12; x < 17; x++) set(img, x, y, [20, 20, 20]);
    patchRect(img, { x: 12, y: 12, w: 5, h: 5 });
    expect(rgbAt(img, 14, 14)).toEqual([120, 120, 125]);
  });
});

describe('filterComponents and trim', () => {
  function twoBlobs(): Rgba {
    const img = createImage(60, 20, [0, 0, 0, 0]);
    for (let y = 2; y < 18; y++) for (let x = 2; x < 30; x++) set(img, x, y, DARK); // big
    for (let y = 8; y < 10; y++) for (let x = 50; x < 52; x++) set(img, x, y, DARK); // tiny, detached
    return img;
  }

  it('keeps only the largest component by default', () => {
    const img = twoBlobs();
    filterComponents(img, 'largest');
    expect(alphaAt(img, 10, 10)).toBe(255);
    expect(alphaAt(img, 50, 8)).toBe(0);
  });

  it('keeps detached parts above 0.5% of the largest when asked', () => {
    const img = twoBlobs();
    filterComponents(img, 'all');
    expect(alphaAt(img, 50, 8)).toBe(255);
  });

  it('trims transparent borders and pads by 4 px; empty images give null', () => {
    const img = createImage(20, 20, [0, 0, 0, 0]);
    set(img, 5, 6, DARK);
    set(img, 7, 9, DARK);
    const out = trim(img, 4);
    expect(out?.width).toBe(3 + 8);
    expect(out?.height).toBe(4 + 8);
    expect(trim(createImage(5, 5, [0, 0, 0, 0]))).toBeNull();
  });
});

describe('export', () => {
  it('skips sizes that would upscale and duplicate widths, and resolves native', () => {
    const r = resolveWidths([512, 1024, 'native'], 920);
    expect(r[0]).toMatchObject({ skipped: false, width: 512 });
    expect(r[1]).toMatchObject({ skipped: true });
    expect(r[2]).toMatchObject({ skipped: false, width: 920 });
    expect(resolveWidths([920, 'native'], 920)[1]).toMatchObject({ skipped: true });
  });

  it('encodes a small image to WebP under the budget and refuses to upscale', async () => {
    const img = createImage(64, 64, [0, 0, 0, 0]);
    disc(img, 32, 32, 20, DARK);
    const out = await encodeWebp(img, 32);
    expect(out.buffer.length).toBeLessThan(102_400);
    expect(out.width).toBe(32);
    await expect(encodeWebp(img, 128)).rejects.toThrow(/upscale/);
  });

  it('fails clearly when nothing fits the budget', async () => {
    const noisy = createImage(128, 128, [0, 0, 0, 255]);
    let seed = 7;
    for (let i = 0; i < noisy.data.length; i++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      if (i % 4 !== 3) noisy.data[i] = seed % 256;
    }
    await expect(encodeWebp(noisy, 128, 500)).rejects.toBeInstanceOf(BudgetError);
  });
});
