// Test helper: loads the real dataset and fixtures once per test file.
import { join } from 'node:path';

import type { FloorsFile, GraphFile, LandmarksFile, Layout, ProductsFile, ScenariosFile, StoresFile, Taxonomy } from '../../data/schemas/index.ts';
import { REPO_ROOT, loadRawDataset, readJson, type RawDataset } from '../lib/dataset-io.ts';
import { SCHEMA_NAMES } from '../lib/json-schemas.ts';

export function loadReal(): RawDataset {
  return loadRawDataset(SCHEMA_NAMES);
}

export function clone<T>(value: T): T {
  return structuredClone(value);
}

export function fixture<T>(relative: string): T {
  return readJson(join(REPO_ROOT, 'data', 'fixtures', relative)) as T;
}

export interface Real {
  raw: RawDataset;
  floors: FloorsFile;
  layouts: Layout[];
  stores: StoresFile;
  graph: GraphFile;
  landmarks: LandmarksFile;
  products: ProductsFile;
  categories: Taxonomy;
  scenarios: ScenariosFile;
}

export function real(): Real {
  const raw = loadReal();
  return {
    raw,
    floors: raw.floors as FloorsFile,
    layouts: ['LGF', 'UGF', 'FF', 'SF', 'TF'].map((f) => raw.layouts[f] as Layout),
    stores: raw.stores as StoresFile,
    graph: raw.graph as GraphFile,
    landmarks: raw.landmarks as LandmarksFile,
    products: raw.products as ProductsFile,
    categories: raw.categories as Taxonomy,
    scenarios: raw.scenarios as ScenariosFile,
  };
}
