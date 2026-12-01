// File access for the dataset scripts: the only place that knows the folder layout.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

export const REPO_ROOT = resolve(here, '..', '..');
export const MALL_DIR = join(REPO_ROOT, 'data', 'mall', 'hollow-moon');
export const SCHEMA_DIR = join(REPO_ROOT, 'data', 'schemas');
export const FLOOR_FILES = ['LGF', 'UGF', 'FF', 'SF', 'TF'] as const;

/** Parsed but unvalidated JSON for every dataset file. `undefined` means the file is missing. */
export interface RawDataset {
  mall: unknown;
  floors: unknown;
  layouts: Record<string, unknown>;
  stores: unknown;
  categories: unknown;
  products: unknown;
  landmarks: unknown;
  graph: unknown;
  scenarios: unknown;
  /** Text of the JSON schema files on disk, by schema name. */
  schemaText: Record<string, string | undefined>;
  /** Names of files in `data/fixtures/invalid` are never loaded here. */
  missing: string[];
}

export function readText(path: string): string | undefined {
  return existsSync(path) ? readFileSync(path, 'utf8') : undefined;
}

export function readJson(path: string): unknown {
  const text = readText(path);
  return text === undefined ? undefined : (JSON.parse(text) as unknown);
}

export function writeText(path: string, text: string): void {
  writeFileSync(path, text, 'utf8');
}

export function loadRawDataset(schemaNames: readonly string[], mallDir: string = MALL_DIR, schemaDir: string = SCHEMA_DIR): RawDataset {
  const missing: string[] = [];
  const load = (name: string): unknown => {
    const path = join(mallDir, name);
    if (!existsSync(path)) missing.push(name);
    try {
      return readJson(path);
    } catch (error) {
      throw new Error(`${name} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
    }
  };
  const layouts: Record<string, unknown> = {};
  for (const f of FLOOR_FILES) layouts[f] = load(`layout/${f}.json`);
  const schemaText: Record<string, string | undefined> = {};
  for (const name of schemaNames) schemaText[name] = readText(join(schemaDir, `${name}.schema.json`));
  return {
    mall: load('mall.json'),
    floors: load('floors.json'),
    layouts,
    stores: load('stores.json'),
    categories: load('categories.json'),
    products: load('products.json'),
    landmarks: load('landmarks.json'),
    graph: load('graph.json'),
    scenarios: load('scenarios.json'),
    schemaText,
    missing,
  };
}
