// Runs the cutout pipeline for the configured poses. Reads raw_references (never writes there) and writes WebP files.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import sharp from 'sharp';

import { assertInside, type CutoutConfig, type PoseConfig } from './config-schema.ts';
import { encodeWebp, resolveWidths } from './export.ts';
import { measureComponents, type ComponentBox } from './measure.ts';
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

export interface ExportedFile {
  width: number;
  height: number;
  file: string;
  bytes: number;
  quality: number;
}

export interface PoseResult {
  pose: PoseConfig['pose'];
  files: ExportedFile[];
  skipped: { requested: number; reason: string }[];
  nativeWidth: number;
}

export function sha256File(path: string): string {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

async function loadSource(path: string): Promise<Rgba> {
  const { data, info } = await sharp(path).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { width: info.width, height: info.height, data: new Uint8Array(data) };
}

function cropImage(src: Rgba, c: { x: number; y: number; w: number; h: number }): Rgba {
  const out = createImage(c.w, c.h, [0, 0, 0, 255]);
  for (let y = 0; y < c.h; y++) {
    const from = ((c.y + y) * src.width + c.x) * 4;
    out.data.set(src.data.subarray(from, from + c.w * 4), y * c.w * 4);
  }
  return out;
}

/** Cuts one pose out of its source (no file output). Returns the trimmed transparent image. */
export function cutPose(source: Rgba, pose: PoseConfig, config: CutoutConfig): Rgba {
  assertInside(`pose ${pose.pose}`, pose.crop, source.width, source.height);
  const crop = cropImage(source, pose.crop);
  const bg = sampleBackground(crop);
  const local = <T extends { x: number; y: number }>(r: T): T => ({ ...r, x: r.x - pose.crop.x, y: r.y - pose.crop.y });
  patchesFirst(crop, pose, local);
  eraseShapes(crop, pose.erase.map(local), bg);
  removeBackground(crop, bg, { ...(pose.matte ?? config.matte), seeds: pose.seeds.map(local), neutral: pose.neutral, holes: pose.holes });
  filterComponents(crop, pose.keep);
  cleanEdges(crop, pose.edgeClean);
  const trimmed = trim(crop, 4);
  if (trimmed === null) throw new Error(`pose ${pose.pose}: nothing left after background removal`);
  return trimmed;
}

function patchesFirst(
  crop: Rgba,
  pose: PoseConfig,
  local: <T extends { x: number; y: number }>(r: T) => T,
): void {
  for (const p of pose.patches) patchRect(crop, local(p));
}

export interface RunOptions {
  root: string;
  only?: string | undefined;
  log?: (line: string) => void;
}

export async function runCutout(config: CutoutConfig, options: RunOptions): Promise<PoseResult[]> {
  const log = options.log ?? ((): void => undefined);
  const originals = join(options.root, config.originalsDir);
  const outDir = join(options.root, config.outDir);
  const poses = config.poses.filter((p) => options.only === undefined || p.pose === options.only);
  if (poses.length === 0) throw new Error(`no pose named "${options.only ?? ''}" in the config`);

  const sources = [...new Set(poses.map((p) => p.source))];
  const before = new Map<string, string>();
  for (const s of sources) {
    const path = join(originals, s);
    if (!existsSync(path)) throw new Error(`source image is missing: ${path}`);
    before.set(s, sha256File(path));
  }

  mkdirSync(outDir, { recursive: true });
  const cache = new Map<string, Rgba>();
  const results: PoseResult[] = [];
  for (const pose of poses) {
    let source = cache.get(pose.source);
    if (source === undefined) {
      source = await loadSource(join(originals, pose.source));
      cache.set(pose.source, source);
    }
    const cut = cutPose(source, pose, config);
    for (const name of readdirSync(outDir)) {
      if (new RegExp(`^bix-${pose.pose}-\\d+\\.webp$`).test(name)) rmSync(join(outDir, name));
    }
    const result: PoseResult = { pose: pose.pose, files: [], skipped: [], nativeWidth: cut.width };
    for (const r of resolveWidths(pose.sizes, cut.width)) {
      if (r.skipped) {
        result.skipped.push({ requested: r.requested, reason: r.reason });
        log(`  ${pose.pose}: skipped ${r.requested}px (${r.reason})`);
        continue;
      }
      const encoded = await encodeWebp(cut, r.width);
      const file = `bix-${pose.pose}-${r.width}.webp`;
      writeFileSync(join(outDir, file), encoded.buffer);
      result.files.push({ width: encoded.width, height: encoded.height, file, bytes: encoded.buffer.length, quality: encoded.quality });
      log(`  ${file}  ${encoded.width}x${encoded.height}  ${(encoded.buffer.length / 1024).toFixed(1)} KB  q${encoded.quality}`);
    }
    results.push(result);
  }

  for (const s of sources) {
    if (sha256File(join(originals, s)) !== before.get(s)) {
      throw new Error(`source image changed during the run: ${s}`);
    }
  }
  return results;
}

/** Component boxes per source file, for pinning crops. */
export async function measureSources(config: CutoutConfig, root: string): Promise<Record<string, { size: string; boxes: ComponentBox[] }>> {
  const out: Record<string, { size: string; boxes: ComponentBox[] }> = {};
  for (const s of new Set(config.poses.map((p) => p.source))) {
    const img = await loadSource(join(root, config.originalsDir, s));
    out[s] = { size: `${img.width}x${img.height}`, boxes: measureComponents(img, config.matte.tHigh) };
  }
  return out;
}
