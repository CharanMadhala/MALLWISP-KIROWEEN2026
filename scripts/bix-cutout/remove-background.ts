// Background removal with plain pixel maths (design.md section 5). No model, no network. Pure and deterministic.
import type { EraseShape, Rect } from './config-schema.ts';

/** Raw 8-bit RGBA pixels, row by row. */
export interface Rgba {
  width: number;
  height: number;
  data: Uint8Array;
}

export type Colour = readonly [number, number, number];

export interface MatteOptions {
  tLow: number;
  tHigh: number;
  /** Extra fill starting points for background areas the border fill cannot reach. */
  seeds?: readonly { x: number; y: number }[];
  /** Also treat light, nearly colourless pixels (soft grey shadows) as background when the fill reaches them. */
  neutral?: { maxSpread: number; minLuma: number } | undefined;
  /** Also make enclosed areas of pure background colour at least `minArea` pixels large transparent (glasses lenses). */
  holes?: { maxDist: number; minArea: number } | undefined;
}

export function createImage(width: number, height: number, fill: readonly [number, number, number, number]): Rgba {
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) data.set(fill, i * 4);
  return { width, height, data };
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}

function medianColour(img: Rgba, indices: number[]): Colour {
  const r: number[] = [];
  const g: number[] = [];
  const b: number[] = [];
  for (const p of indices) {
    r.push(img.data[p * 4] ?? 0);
    g.push(img.data[p * 4 + 1] ?? 0);
    b.push(img.data[p * 4 + 2] ?? 0);
  }
  return [median(r), median(g), median(b)];
}

/** Median colour of the one-pixel border of the image. */
export function sampleBackground(img: Rgba): Colour {
  const { width: w, height: h } = img;
  const idx: number[] = [];
  for (let x = 0; x < w; x++) idx.push(x, (h - 1) * w + x);
  for (let y = 1; y < h - 1; y++) idx.push(y * w, y * w + w - 1);
  return medianColour(img, idx);
}

function paint(img: Rgba, p: number, colour: Colour): void {
  img.data[p * 4] = colour[0];
  img.data[p * 4 + 1] = colour[1];
  img.data[p * 4 + 2] = colour[2];
  img.data[p * 4 + 3] = 255;
}

/** Paints rectangles or ellipses with the background colour (bubbles, shadows). Shapes may extend past the image. */
export function eraseShapes(img: Rgba, shapes: readonly EraseShape[], background: Colour): void {
  for (const s of shapes) {
    const cx = s.x + s.w / 2;
    const cy = s.y + s.h / 2;
    const x0 = Math.max(0, s.x);
    const y0 = Math.max(0, s.y);
    const x1 = Math.min(img.width, s.x + s.w);
    const y1 = Math.min(img.height, s.y + s.h);
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        if (s.shape === 'ellipse') {
          const dx = (x + 0.5 - cx) / (s.w / 2);
          const dy = (y + 0.5 - cy) / (s.h / 2);
          if (dx * dx + dy * dy > 1) continue;
        }
        paint(img, y * img.width + x, background);
      }
    }
  }
}

/** Fills a rectangle with the median colour of a ring just outside it (Apple-logo patch). */
export function patchRect(img: Rgba, rect: Rect, ring = 3): void {
  const ringPixels: number[] = [];
  const x0 = Math.max(0, rect.x - ring);
  const y0 = Math.max(0, rect.y - ring);
  const x1 = Math.min(img.width, rect.x + rect.w + ring);
  const y1 = Math.min(img.height, rect.y + rect.h + ring);
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const inside = x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
      if (!inside) ringPixels.push(y * img.width + x);
    }
  }
  if (ringPixels.length === 0) return;
  const colour = medianColour(img, ringPixels);
  const px1 = Math.min(img.width, rect.x + rect.w);
  const py1 = Math.min(img.height, rect.y + rect.h);
  for (let y = Math.max(0, rect.y); y < py1; y++) {
    for (let x = Math.max(0, rect.x); x < px1; x++) paint(img, y * img.width + x, colour);
  }
}

function distance(img: Rgba, p: number, bg: Colour): number {
  const dr = (img.data[p * 4] ?? 0) - bg[0];
  const dg = (img.data[p * 4 + 1] ?? 0) - bg[1];
  const db = (img.data[p * 4 + 2] ?? 0) - bg[2];
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/**
 * Finds enclosed areas that are still the pure background colour (for example white seen through glasses)
 * and large enough not to be a highlight, and starts the fill inside each one.
 */
function openHoles(
  img: Rgba,
  bg: Colour,
  reached: Uint8Array,
  holes: { maxDist: number; minArea: number },
  w: number,
  h: number,
  start: (p: number) => void,
): void {
  const seen = new Uint8Array(w * h);
  for (let s = 0; s < w * h; s++) {
    if (seen[s] === 1 || reached[s] === 1 || distance(img, s, bg) >= holes.maxDist) continue;
    const area: number[] = [];
    const stack = [s];
    seen[s] = 1;
    while (stack.length > 0) {
      const p = stack.pop() as number;
      area.push(p);
      const x = p % w;
      const y = (p - x) / w;
      for (const n of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1]) {
        if (n >= 0 && seen[n] === 0 && reached[n] === 0 && distance(img, n, bg) < holes.maxDist) {
          seen[n] = 1;
          stack.push(n);
        }
      }
    }
    if (area.length >= holes.minArea) {
      for (const p of area) start(p);
    }
  }
}

/**
 * Makes the background transparent.
 * 1. Fill from the border (and any seeds) through pixels closer than `tHigh` to the background colour.
 * 2. Inside that region, alpha ramps from 0 at `tLow` to 1 at `tHigh`, so fur and wing tips fade softly.
 * 3. Partly transparent pixels take the colour of nearby solid pixels (defringe), so no white halo remains.
 * Areas the fill never reaches (eye highlights, enclosed whites) stay opaque.
 */
export function removeBackground(img: Rgba, bg: Colour, options: MatteOptions): void {
  const { width: w, height: h } = img;
  const { tLow, tHigh } = options;
  const reached = new Uint8Array(w * h);
  const stack: number[] = [];
  const neutral = options.neutral;
  const isNeutral = (p: number): boolean => {
    if (neutral === undefined) return false;
    const r = img.data[p * 4] ?? 0;
    const g = img.data[p * 4 + 1] ?? 0;
    const b = img.data[p * 4 + 2] ?? 0;
    return Math.max(r, g, b) - Math.min(r, g, b) <= neutral.maxSpread && (r + g + b) / 3 >= neutral.minLuma;
  };
  const push = (p: number): void => {
    if (reached[p] === 0 && (distance(img, p, bg) < tHigh || isNeutral(p))) {
      reached[p] = 1;
      stack.push(p);
    }
  };
  for (let x = 0; x < w; x++) {
    push(x);
    push((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    push(y * w);
    push(y * w + w - 1);
  }
  for (const s of options.seeds ?? []) {
    if (s.x >= 0 && s.x < w && s.y >= 0 && s.y < h) push(s.y * w + s.x);
  }
  const flood = (): void => {
    while (stack.length > 0) {
      const p = stack.pop() as number;
      const x = p % w;
      const y = (p - x) / w;
      if (x > 0) push(p - 1);
      if (x < w - 1) push(p + 1);
      if (y > 0) push(p - w);
      if (y < h - 1) push(p + w);
    }
  };
  flood();
  if (options.holes !== undefined) openHoles(img, bg, reached, options.holes, w, h, (p) => { reached[p] = 1; stack.push(p); });
  flood();
  for (let p = 0; p < w * h; p++) {
    if (reached[p] === 0) {
      img.data[p * 4 + 3] = 255;
      continue;
    }
    const alpha = isNeutral(p) ? 0 : Math.min(1, Math.max(0, (distance(img, p, bg) - tLow) / (tHigh - tLow)));
    img.data[p * 4 + 3] = Math.round(alpha * 255);
  }
  defringe(img);
}

const DEFRINGE_RADIUS = 3;

/**
 * Replaces the colour of partly transparent pixels with the average colour of fully opaque pixels nearby,
 * so the white of the old background does not show as a halo. Pixels with no opaque neighbour keep their colour.
 */
function defringe(img: Rgba): void {
  const { width: w, height: h } = img;
  const solid = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) solid[p] = (img.data[p * 4 + 3] ?? 0) === 255 ? 1 : 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const a = img.data[p * 4 + 3] ?? 0;
      if (a === 0 || a === 255) continue;
      let r = 0;
      let g = 0;
      let b = 0;
      let n = 0;
      for (let dy = -DEFRINGE_RADIUS; dy <= DEFRINGE_RADIUS; dy++) {
        for (let dx = -DEFRINGE_RADIUS; dx <= DEFRINGE_RADIUS; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const q = ny * w + nx;
          if (solid[q] === 1) {
            r += img.data[q * 4] ?? 0;
            g += img.data[q * 4 + 1] ?? 0;
            b += img.data[q * 4 + 2] ?? 0;
            n++;
          }
        }
      }
      if (n > 0) {
        img.data[p * 4] = Math.round(r / n);
        img.data[p * 4 + 1] = Math.round(g / n);
        img.data[p * 4 + 2] = Math.round(b / n);
      }
    }
  }
}

/**
 * Rebuilds the colour of the outermost `radius` pixels of the figure from the pixels just inside,
 * so any pale rim left from the old background does not glow on a dark background. Alpha is unchanged.
 */
export function cleanEdges(img: Rgba, radius: number): void {
  if (radius <= 0) return;
  const { width: w, height: h } = img;
  const alpha = (p: number): number => img.data[p * 4 + 3] ?? 0;
  // ring[p] = 1 for the first layer next to the transparent area, 2 for the next, and so on up to radius.
  const ring = new Uint8Array(w * h);
  const isSolid = (p: number): boolean => alpha(p) >= 128;
  const near = (x: number, y: number, layer: number): boolean => {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) return true;
        const q = ny * w + nx;
        if (layer === 1 ? !isSolid(q) : ring[q] === layer - 1) return true;
      }
    }
    return false;
  };
  for (let layer = 1; layer <= radius; layer++) {
    const found: number[] = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = y * w + x;
        if (isSolid(p) && ring[p] === 0 && near(x, y, layer)) found.push(p);
      }
    }
    for (const p of found) ring[p] = layer;
  }
  const source = new Uint8Array(img.data);
  const reach = radius + 3;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const partlyClear = alpha(p) > 0 && !isSolid(p);
      if (ring[p] === 0 && !partlyClear) continue;
      let r = 0;
      let g = 0;
      let b = 0;
      let n = 0;
      for (let dy = -reach; dy <= reach; dy++) {
        for (let dx = -reach; dx <= reach; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const q = ny * w + nx;
          if (isSolid(q) && ring[q] === 0) {
            r += source[q * 4] ?? 0;
            g += source[q * 4 + 1] ?? 0;
            b += source[q * 4 + 2] ?? 0;
            n++;
          }
        }
      }
      if (n > 0) {
        img.data[p * 4] = Math.round(r / n);
        img.data[p * 4 + 1] = Math.round(g / n);
        img.data[p * 4 + 2] = Math.round(b / n);
      }
    }
  }
}

/** Keeps the largest opaque component, or with `all` every component above 0.5% of the largest. Others become transparent. */
export function filterComponents(img: Rgba, keep: 'largest' | 'all'): void {
  const { width: w, height: h } = img;
  const label = new Int32Array(w * h);
  const sizes: number[] = [0];
  let next = 1;
  for (let start = 0; start < w * h; start++) {
    if (label[start] !== 0 || (img.data[start * 4 + 3] ?? 0) <= 8) continue;
    let size = 0;
    const stack = [start];
    label[start] = next;
    while (stack.length > 0) {
      const p = stack.pop() as number;
      size++;
      const x = p % w;
      const y = (p - x) / w;
      const neighbours = [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1];
      for (const n of neighbours) {
        if (n >= 0 && label[n] === 0 && (img.data[n * 4 + 3] ?? 0) > 8) {
          label[n] = next;
          stack.push(n);
        }
      }
    }
    sizes.push(size);
    next++;
  }
  const largest = Math.max(0, ...sizes);
  const minSize = keep === 'largest' ? largest : largest * 0.005;
  for (let p = 0; p < w * h; p++) {
    const l = label[p] ?? 0;
    if (l === 0 || (sizes[l] ?? 0) < minSize) img.data[p * 4 + 3] = 0;
  }
}

/** Crops transparent borders and adds `padding` transparent pixels on every side. Returns null for an empty image. */
export function trim(img: Rgba, padding = 4): Rgba | null {
  const { width: w, height: h } = img;
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if ((img.data[(y * w + x) * 4 + 3] ?? 0) > 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  const outW = maxX - minX + 1 + padding * 2;
  const outH = maxY - minY + 1 + padding * 2;
  const out = createImage(outW, outH, [0, 0, 0, 0]);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const from = (y * w + x) * 4;
      const to = ((y - minY + padding) * outW + (x - minX + padding)) * 4;
      out.data.set(img.data.subarray(from, from + 4), to);
    }
  }
  return out;
}
