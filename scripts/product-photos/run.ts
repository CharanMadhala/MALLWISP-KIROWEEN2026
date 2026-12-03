// Fetches, resizes and records one openly licensed photo per product (S11, I-19). Dev only, never imported from src/.
// Source: Openverse (anonymous, about 1 request per second). Licences: CC0, PDM, CC BY (owner answer 1A).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import sharp, { type OverlayOptions } from 'sharp';

import { creditLine, rankCandidates, type OpenverseResult } from './pick.ts';
import { queriesFor, relevanceWords, type PhotoProduct } from './query.ts';

export interface PhotoEntry {
  file: string;
  openverseId: string;
  title: string;
  sourceUrl: string;
  creator: string;
  creatorUrl: string;
  license: string;
  licenseVersion: string;
  licenseUrl: string;
  query: string;
  approved: boolean;
}

export interface Decisions {
  /** Openverse ids that must not be used for a product (swapped away after review). */
  excluded: Record<string, string[]>;
  /** Products that keep the placeholder. */
  dropped: string[];
}

export interface Paths {
  root: string;
  cacheDir: string;
  imageDir: string;
  manifest: string;
  decisions: string;
  sheet: string;
}

export function pathsFor(root: string): Paths {
  return {
    root,
    cacheDir: join(root, 'scripts', 'product-photos', '.cache'),
    imageDir: join(root, 'public', 'products'),
    manifest: join(root, 'src', 'assets', 'products', 'photos.json'),
    decisions: join(root, 'scripts', 'product-photos', 'decisions.json'),
    sheet: join(root, 'design', 'previews', 'product-photos.html'),
  };
}

const API = 'https://api.openverse.org/v1/images/';
const USER_AGENT = 'MallWisp-dev/0.1 (Kiroween 2026 prototype; product photo picker)';
const MIN_GAP_MS = 1100;
const MAX_BYTES = 40 * 1024;
const SIZE = 480;

let lastRequest = 0;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchWithTimeout(url: string, ms: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: controller.signal, redirect: 'follow' });
  } finally {
    clearTimeout(timer);
  }
}

/** One cached search. Waits between requests and retries 429 and 5xx a bounded number of times. */
export async function search(query: string, cacheDir: string, log: (line: string) => void): Promise<OpenverseResult[]> {
  mkdirSync(cacheDir, { recursive: true });
  const key = createHash('sha1').update(query).digest('hex').slice(0, 16);
  const cached = join(cacheDir, `${key}.json`);
  if (existsSync(cached)) return (JSON.parse(readFileSync(cached, 'utf8')) as { results: OpenverseResult[] }).results;
  const url = `${API}?${new URLSearchParams({ q: query, license: 'cc0,pdm,by', page_size: '20', mature: 'false' }).toString()}`;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const wait = lastRequest + MIN_GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    lastRequest = Date.now();
    let response: Response;
    try {
      response = await fetchWithTimeout(url, 20_000);
    } catch (error) {
      log(`  search "${query}" failed (${error instanceof Error ? error.message : String(error)}), retrying`);
      await sleep(3000 * (attempt + 1));
      continue;
    }
    if (response.status === 429 || response.status >= 500) {
      log(`  search "${query}" got ${String(response.status)}, waiting`);
      await sleep(10_000 * (attempt + 1));
      continue;
    }
    if (!response.ok) throw new Error(`search "${query}" failed with ${String(response.status)}`);
    const body = (await response.json()) as { results: OpenverseResult[] };
    writeFileSync(cached, JSON.stringify({ query, results: body.results }));
    return body.results;
  }
  throw new Error(`search "${query}" kept failing`);
}

/** Downloads and converts one photo to a square WebP under the budget. Returns false if the download failed. */
async function saveImage(url: string, out: string): Promise<boolean> {
  let response: Response;
  try {
    response = await fetchWithTimeout(url, 25_000);
  } catch {
    return false;
  }
  if (!response.ok) return false;
  const input = Buffer.from(await response.arrayBuffer());
  try {
    let last: Buffer | undefined;
    for (const size of [SIZE, 400, 320]) {
      for (let quality = 80; quality >= 50; quality -= 5) {
        last = await sharp(input).rotate().resize(size, size, { fit: 'cover', position: 'attention' }).webp({ quality }).toBuffer();
        if (last.length <= MAX_BYTES) {
          writeFileSync(out, last);
          return true;
        }
      }
    }
    if (last !== undefined) {
      writeFileSync(out, last);
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

export function readJson<T>(path: string, fallback: T): T {
  return existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as T) : fallback;
}

function writeJson(path: string, value: unknown): void {
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

export interface RunOptions {
  products: readonly PhotoProduct[];
  brandWords: readonly string[];
  paths: Paths;
  only?: readonly string[];
  log: (line: string) => void;
}

/** Fills every missing (or named) product. Existing entries are kept, so a run can be resumed. */
export async function fetchPhotos(options: RunOptions): Promise<Record<string, PhotoEntry>> {
  const { paths, log } = options;
  const manifest = readJson<Record<string, PhotoEntry>>(paths.manifest, {});
  const decisions = readJson<Decisions>(paths.decisions, { excluded: {}, dropped: [] });
  mkdirSync(paths.imageDir, { recursive: true });
  const targets = options.products.filter((p) => (options.only === undefined ? manifest[p.id] === undefined : options.only.includes(p.id)));
  for (const product of targets) {
    if (decisions.dropped.includes(product.id)) continue;
    const used = new Set(Object.entries(manifest).filter(([id]) => id !== product.id).map(([, e]) => e.openverseId));
    for (const id of decisions.excluded[product.id] ?? []) used.add(id);
    const queries = queriesFor(product);
    const batches: OpenverseResult[][] = [];
    for (const query of queries) batches.push(await search(query, paths.cacheDir, log));
    const words = relevanceWords(product);
    const relevance = { ...words, colour: product.attributes['colour'], material: product.attributes['material'] };
    const ranked = rankCandidates(batches, { brandWords: options.brandWords, used }, relevance);
    const queryOf = (id: string) => queries[batches.findIndex((batch) => batch.some((r) => r.id === id))] ?? queries[0] ?? '';
    let done = false;
    for (const chosen of ranked) {
      const file = `${product.id}.webp`;
      if (!(await saveImage(chosen.url, join(paths.imageDir, file)))) {
        used.add(chosen.id);
        continue;
      }
      const query = queryOf(chosen.id);
      manifest[product.id] = {
        file,
        openverseId: chosen.id,
        title: (chosen.title ?? '').slice(0, 120),
        sourceUrl: chosen.foreign_landing_url ?? '',
        creator: (chosen.creator ?? '').slice(0, 80),
        creatorUrl: chosen.creator_url ?? '',
        license: chosen.license.toLowerCase(),
        licenseVersion: chosen.license_version ?? '',
        licenseUrl: chosen.license_url ?? '',
        query,
        approved: false,
      };
      log(`${product.id}  "${query}"  ${chosen.license} ${chosen.license_version ?? ''}  ${chosen.id}  (${String(ranked.length)} candidates)`);
      writeJson(paths.manifest, sortKeys(manifest));
      done = true;
      break;
    }
    if (!done) log(`${product.id}  no photo found (${product.name})`);
  }
  return manifest;
}

function sortKeys<T>(record: Record<string, T>): Record<string, T> {
  return Object.fromEntries(Object.entries(record).sort(([a], [b]) => a.localeCompare(b)));
}

/** Swap: excludes the current photo and fetches the next one. Drop: keeps the placeholder. */
export async function swapOrDrop(kind: 'swap' | 'drop', ids: readonly string[], options: RunOptions): Promise<void> {
  const { paths } = options;
  const manifest = readJson<Record<string, PhotoEntry>>(paths.manifest, {});
  const decisions = readJson<Decisions>(paths.decisions, { excluded: {}, dropped: [] });
  for (const id of ids) {
    const entry = manifest[id];
    if (entry !== undefined) decisions.excluded[id] = [...new Set([...(decisions.excluded[id] ?? []), entry.openverseId])];
    if (kind === 'drop' && !decisions.dropped.includes(id)) decisions.dropped.push(id);
    delete manifest[id];
    const file = join(paths.imageDir, `${id}.webp`);
    if (existsSync(file)) rmSync(file);
  }
  decisions.dropped.sort();
  writeJson(paths.decisions, decisions);
  writeJson(paths.manifest, sortKeys(manifest));
  if (kind === 'swap') await fetchPhotos({ ...options, only: ids });
}

export function approveAll(paths: Paths): number {
  const manifest = readJson<Record<string, PhotoEntry>>(paths.manifest, {});
  let count = 0;
  for (const entry of Object.values(manifest)) {
    if (!entry.approved) count += 1;
    entry.approved = true;
  }
  writeJson(paths.manifest, manifest);
  return count;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The owner's review page: every product with its photo, query, licence and credit. */
export function renderSheet(products: readonly PhotoProduct[], manifest: Record<string, PhotoEntry>, dropped: readonly string[]): string {
  const cells = products
    .map((p) => {
      const e = manifest[p.id];
      const body =
        e === undefined
          ? `<div class="ph">${dropped.includes(p.id) ? 'Dropped (placeholder)' : 'No photo (placeholder)'}</div>`
          : `<img src="../../public/products/${esc(e.file)}" alt="" loading="lazy" width="160" height="160" />`;
      const credit = e === undefined ? '' : `<small>${esc(creditLine({ title: e.title, creator: e.creator, license: e.license, licenseVersion: e.licenseVersion }))} · <a href="${esc(e.sourceUrl)}" target="_blank" rel="noopener noreferrer">source</a> · ${e.approved ? 'approved' : 'not approved'}</small><small>query: ${esc(e.query)}</small>`;
      return `<figure><b>${esc(p.id)}</b>${body}<figcaption>${esc(p.name)}${credit}</figcaption></figure>`;
    })
    .join('\n');
  const count = Object.keys(manifest).length;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>MallWisp · Product photo review (S11)</title>
<style>
  body { font: 14px/1.4 Inter, system-ui, sans-serif; margin: 24px; color: #111; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 16px; }
  figure { margin: 0; display: flex; flex-direction: column; gap: 6px; border: 2px solid #111; border-radius: 12px; padding: 10px; background: #FAF7F2; }
  img, .ph { width: 160px; height: 160px; object-fit: cover; border-radius: 8px; border: 1px solid #EBE6DD; background: #fff; }
  .ph { display: grid; place-items: center; text-align: center; color: #5A5A5A; }
  figcaption { display: flex; flex-direction: column; gap: 2px; }
  small { color: #5A5A5A; }
</style>
</head>
<body>
<h1>Product photo review</h1>
<p>${String(count)} of ${String(products.length)} products have a photo. Licences: CC0, Public Domain Mark and CC BY only, from Openverse. Look for wrong products and visible logos. Generated by <code>npm run photos:fetch</code>; swap with <code>-- --swap PR-...</code>, drop with <code>-- --drop PR-...</code>, approve with <code>-- --approve-all</code>.</p>
<div class="grid">
${cells}
</div>
</body>
</html>
`;
}

/** A PNG contact sheet (labelled tiles) for Kiro's own first review pass. Several pages of `perPage` tiles. */
export async function renderContactPngs(products: readonly PhotoProduct[], manifest: Record<string, PhotoEntry>, paths: Paths, outDir: string, perPage = 48): Promise<string[]> {
  mkdirSync(outDir, { recursive: true });
  const tile = 150;
  const label = 34;
  const cols = 8;
  const files: string[] = [];
  for (let page = 0; page * perPage < products.length; page += 1) {
    const slice = products.slice(page * perPage, (page + 1) * perPage);
    const rows = Math.ceil(slice.length / cols);
    const composites: OverlayOptions[] = [];
    for (const [i, p] of slice.entries()) {
      const x = (i % cols) * tile;
      const y = Math.floor(i / cols) * (tile + label);
      const e = manifest[p.id];
      if (e !== undefined) {
        const img = await sharp(join(paths.imageDir, e.file)).resize(tile - 6, tile - 6).toBuffer();
        composites.push({ input: img, left: x + 3, top: y + 3 });
      }
      const text = `${p.id.replace('PR-', '')} ${p.name.slice(0, 22)}`;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${String(tile)}" height="${String(label)}"><text x="3" y="13" font-size="11" font-family="sans-serif">${esc(text)}</text><text x="3" y="28" font-size="10" font-family="sans-serif" fill="#555">${esc((e?.query ?? 'NO PHOTO').slice(0, 26))}</text></svg>`;
      composites.push({ input: Buffer.from(svg), left: x, top: y + tile });
    }
    const out = join(outDir, `contact-${String(page + 1)}.png`);
    await sharp({ create: { width: cols * tile, height: rows * (tile + label), channels: 3, background: '#ffffff' } }).composite(composites).png().toFile(out);
    files.push(out);
  }
  return files;
}

// ---------- Manual pick pass (Kiro's first review, owner answer 4) ----------
// The automatic pick is the first ranked result, which Openverse's tags often make wrong. In this pass the top
// candidates of each product are shown side by side and a reviewer writes the chosen number into picks.json.

export const CANDIDATES_PER_PRODUCT = 8;

interface CandidateFile {
  [productId: string]: { query: string; result: OpenverseResult }[];
}

async function mapLimit<T>(items: readonly T[], limit: number, fn: (item: T) => Promise<void>): Promise<void> {
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const item = items[next];
      next += 1;
      if (item !== undefined) await fn(item);
    }
  });
  await Promise.all(workers);
}

/** Collects the top candidates per product and downloads small thumbnails for the review sheets. */
export async function collectCandidates(options: RunOptions): Promise<CandidateFile> {
  const { paths, log } = options;
  const out: CandidateFile = {};
  const thumbs = join(paths.cacheDir, 'thumbs');
  mkdirSync(thumbs, { recursive: true });
  const decisions = readJson<Decisions>(paths.decisions, { excluded: {}, dropped: [] });
  for (const product of options.products) {
    const queries = queriesFor(product);
    const batches: OpenverseResult[][] = [];
    for (const query of queries) batches.push(await search(query, paths.cacheDir, log));
    const relevance = { ...relevanceWords(product), colour: product.attributes['colour'], material: product.attributes['material'] };
    const used = new Set(decisions.excluded[product.id] ?? []);
    const ranked = rankCandidates(batches, { brandWords: options.brandWords, used }, relevance);
    // Fill up with acceptable but untagged results, so a good photo without tags can still be chosen.
    const loose = rankCandidates(batches, { brandWords: options.brandWords, used }, { required: [], excluded: relevance.excluded });
    const list = [...ranked, ...loose.filter((r) => !ranked.some((x) => x.id === r.id))].slice(0, CANDIDATES_PER_PRODUCT);
    out[product.id] = list.map((result) => ({ query: queries[batches.findIndex((b) => b.some((r) => r.id === result.id))] ?? '', result }));
  }
  const all = [...new Map(Object.values(out).flat().map((c) => [c.result.id, c.result])).values()];
  let done = 0;
  await mapLimit(all, 6, async (result) => {
    const file = join(thumbs, `${result.id}.webp`);
    if (!existsSync(file)) {
      try {
        const response = await fetchWithTimeout(result.url, 20_000);
        if (response.ok) {
          const buffer = await sharp(Buffer.from(await response.arrayBuffer())).rotate().resize(150, 150, { fit: 'cover', position: 'attention' }).webp({ quality: 70 }).toBuffer();
          writeFileSync(file, buffer);
        }
      } catch {
        // A thumbnail that fails to load is shown as a grey box and cannot be picked.
      }
    }
    done += 1;
    if (done % 100 === 0) log(`  thumbnails ${String(done)} of ${String(all.length)}`);
  });
  writeJson(join(paths.cacheDir, 'candidates.json'), out);
  return out;
}

/** Review sheets: one row per product, candidates numbered 1 to 8. */
export async function renderCandidateSheets(products: readonly PhotoProduct[], candidates: CandidateFile, paths: Paths, perSheet = 8): Promise<string[]> {
  const thumbs = join(paths.cacheDir, 'thumbs');
  const outDir = join(paths.cacheDir, 'review');
  mkdirSync(outDir, { recursive: true });
  const cell = 150;
  const labelW = 170;
  const files: string[] = [];
  for (let sheet = 0; sheet * perSheet < products.length; sheet += 1) {
    const slice = products.slice(sheet * perSheet, (sheet + 1) * perSheet);
    const composites: OverlayOptions[] = [];
    for (const [row, p] of slice.entries()) {
      const y = row * (cell + 4);
      const label = `<svg xmlns="http://www.w3.org/2000/svg" width="${String(labelW)}" height="${String(cell)}"><text x="4" y="20" font-size="13" font-family="sans-serif" font-weight="bold">${esc(p.id.replace('PR-', ''))}</text>${wrap(p.name, 20).map((line, i) => `<text x="4" y="${String(40 + i * 16)}" font-size="12" font-family="sans-serif">${esc(line)}</text>`).join('')}<text x="4" y="${String(cell - 8)}" font-size="11" font-family="sans-serif" fill="#555">${esc(Object.values(p.attributes).join(' ').slice(0, 26))}</text></svg>`;
      composites.push({ input: Buffer.from(label), left: 0, top: y });
      for (const [i, c] of (candidates[p.id] ?? []).entries()) {
        const file = join(thumbs, `${c.result.id}.webp`);
        const x = labelW + i * (cell + 4);
        if (existsSync(file)) composites.push({ input: await sharp(file).resize(cell, cell).toBuffer(), left: x, top: y });
        composites.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="28" height="22"><rect width="28" height="22" fill="#111"/><text x="14" y="16" font-size="15" font-family="sans-serif" fill="#fff" text-anchor="middle">${String(i + 1)}</text></svg>`), left: x, top: y });
      }
    }
    const out = join(outDir, `sheet-${String(sheet + 1).padStart(2, '0')}.png`);
    await sharp({ create: { width: labelW + CANDIDATES_PER_PRODUCT * (cell + 4), height: slice.length * (cell + 4), channels: 3, background: '#dddddd' } }).composite(composites).png().toFile(out);
    files.push(out);
  }
  return files;
}

function wrap(text: string, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    if ((line + ' ' + word).trim().length > width && line !== '') {
      lines.push(line);
      line = word;
    } else line = (line + ' ' + word).trim();
  }
  if (line !== '') lines.push(line);
  return lines.slice(0, 4);
}

/**
 * Applies picks.json ({ productId: number }, 1-based, 0 = keep the placeholder). Rebuilds the manifest for every
 * picked product; a photo picked twice is refused so no photo repeats.
 */
export async function applyPicks(options: RunOptions): Promise<void> {
  const { paths, log } = options;
  const candidates = readJson<CandidateFile>(join(paths.cacheDir, 'candidates.json'), {});
  const picks = readJson<Record<string, number>>(join(paths.root, 'scripts', 'product-photos', 'picks.json'), {});
  const manifest: Record<string, PhotoEntry> = {};
  const used = new Set<string>();
  mkdirSync(paths.imageDir, { recursive: true });
  for (const name of existsSync(paths.imageDir) ? readdirSafe(paths.imageDir) : []) rmSync(join(paths.imageDir, name));
  for (const product of options.products) {
    const n = picks[product.id] ?? 0;
    const chosen = n > 0 ? candidates[product.id]?.[n - 1] : undefined;
    if (chosen === undefined) continue;
    if (used.has(chosen.result.id)) {
      log(`${product.id}: photo already used by another product, skipped`);
      continue;
    }
    const file = `${product.id}.webp`;
    if (!(await saveImage(chosen.result.url, join(paths.imageDir, file)))) {
      log(`${product.id}: download failed`);
      continue;
    }
    used.add(chosen.result.id);
    const r = chosen.result;
    manifest[product.id] = {
      file,
      openverseId: r.id,
      title: (r.title ?? '').slice(0, 120),
      sourceUrl: r.foreign_landing_url ?? '',
      creator: (r.creator ?? '').slice(0, 80),
      creatorUrl: r.creator_url ?? '',
      license: r.license.toLowerCase(),
      licenseVersion: r.license_version ?? '',
      licenseUrl: r.license_url ?? '',
      query: chosen.query,
      approved: false,
    };
  }
  writeJson(paths.manifest, sortKeys(manifest));
  log(`photos: ${String(Object.keys(manifest).length)} picked photos saved`);
}

function readdirSafe(dir: string): string[] {
  try {
    return readdirSync(dir).filter((name) => name.endsWith('.webp'));
  } catch {
    return [];
  }
}
