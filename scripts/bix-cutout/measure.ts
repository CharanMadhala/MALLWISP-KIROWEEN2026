// Prints bounding boxes of the non-background parts of a source image, used to pin crop boxes in the config.
import { sampleBackground, type Rgba } from './remove-background.ts';

export interface ComponentBox {
  x: number;
  y: number;
  w: number;
  h: number;
  pixels: number;
}

/** Finds 4-connected groups of pixels further than `threshold` from the background colour. Groups under `minPixels` are ignored. */
export function measureComponents(img: Rgba, threshold = 40, minPixels = 500): ComponentBox[] {
  const { width: w, height: h } = img;
  const bg = sampleBackground(img);
  const mask = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) {
    const dr = (img.data[p * 4] ?? 0) - bg[0];
    const dg = (img.data[p * 4 + 1] ?? 0) - bg[1];
    const db = (img.data[p * 4 + 2] ?? 0) - bg[2];
    mask[p] = Math.sqrt(dr * dr + dg * dg + db * db) >= threshold ? 1 : 0;
  }
  const boxes: ComponentBox[] = [];
  for (let start = 0; start < w * h; start++) {
    if (mask[start] !== 1) continue;
    let minX = w;
    let minY = h;
    let maxX = 0;
    let maxY = 0;
    let pixels = 0;
    const stack = [start];
    mask[start] = 2;
    while (stack.length > 0) {
      const p = stack.pop() as number;
      const x = p % w;
      const y = (p - x) / w;
      pixels++;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      for (const n of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1]) {
        if (n >= 0 && mask[n] === 1) {
          mask[n] = 2;
          stack.push(n);
        }
      }
    }
    if (pixels >= minPixels) boxes.push({ x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1, pixels });
  }
  return boxes.sort((a, b) => b.pixels - a.pixels);
}
