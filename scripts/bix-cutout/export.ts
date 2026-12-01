// Resizing without upscaling and WebP encoding under the 100 KB budget (bix.md section 9, design.md section 7).
import sharp from 'sharp';

import type { Rgba } from './remove-background.ts';

export const MAX_BYTES = 102_400;
export const QUALITY_STEPS = [90, 85, 80, 75, 70, 65, 60] as const;

export interface ResolvedWidth {
  requested: number | 'native';
  width: number;
  skipped: false;
}

export interface SkippedWidth {
  requested: number;
  skipped: true;
  reason: string;
}

/** Turns the configured sizes into export widths. A size larger than the native width is skipped, never upscaled. */
export function resolveWidths(
  sizes: readonly (number | 'native')[],
  nativeWidth: number,
): (ResolvedWidth | SkippedWidth)[] {
  const out: (ResolvedWidth | SkippedWidth)[] = [];
  const used = new Set<number>();
  for (const requested of sizes) {
    const width = requested === 'native' ? nativeWidth : requested;
    if (width > nativeWidth) {
      out.push({ requested: width, skipped: true, reason: `would upscale (native width is ${nativeWidth})` });
    } else if (used.has(width)) {
      out.push({ requested: width, skipped: true, reason: 'same width already exported' });
    } else {
      used.add(width);
      out.push({ requested, width, skipped: false });
    }
  }
  return out;
}

export interface EncodedImage {
  buffer: Buffer;
  quality: number;
  width: number;
  height: number;
}

export class BudgetError extends Error {}

/** Resizes to `width` and encodes the highest WebP quality (90 down to 60) that fits under `maxBytes`. */
export async function encodeWebp(img: Rgba, width: number, maxBytes = MAX_BYTES): Promise<EncodedImage> {
  if (width > img.width) throw new Error(`refusing to upscale ${img.width}px to ${width}px`);
  const base = sharp(Buffer.from(img.data), { raw: { width: img.width, height: img.height, channels: 4 } });
  const resized = width === img.width ? base : base.resize({ width, kernel: 'lanczos3' });
  const raw = await resized.raw().toBuffer({ resolveWithObject: true });
  for (const quality of QUALITY_STEPS) {
    const buffer = await sharp(raw.data, { raw: raw.info })
      .webp({ quality, alphaQuality: 100, effort: 6 })
      .toBuffer();
    if (buffer.length <= maxBytes) {
      return { buffer, quality, width: raw.info.width, height: raw.info.height };
    }
  }
  throw new BudgetError(
    `a ${width}px WebP stays over ${maxBytes} bytes even at quality ${QUALITY_STEPS[QUALITY_STEPS.length - 1]}`,
  );
}
