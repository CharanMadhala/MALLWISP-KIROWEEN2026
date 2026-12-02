// Lazy loader for the map data and the routing graph. Each file is its own chunk, fetched on first use,
// so the screens that need the map pay for it and the rest of the app does not.
import type { GraphData } from '../../../domain/routing';
import { buildMapData } from './map-data';
import type { FloorsInput, StoresInput } from './map-data';
import type { FloorLayout, MapData } from './types';

const FILES = import.meta.glob<unknown>(
  ['/data/mall/hollow-moon/{floors,stores,graph,landmarks}.json', '/data/mall/hollow-moon/layout/*.json'],
  { import: 'default' },
);
const DIR = '/data/mall/hollow-moon';
export const FLOOR_ORDER = ['LGF', 'UGF', 'FF', 'SF', 'TF'] as const;

async function read(path: string): Promise<unknown> {
  const loader = FILES[path];
  if (loader === undefined) throw new Error(`Mall data file missing: ${path}`);
  return loader();
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function asLayout(value: unknown, path: string): FloorLayout {
  if (!isObject(value) || typeof value['floor'] !== 'string') throw new Error(`${path} is not a layout file.`);
  for (const key of ['corridors', 'voids', 'gardens', 'fireCores', 'units', 'landmarks', 'pillars']) {
    if (!Array.isArray(value[key])) throw new Error(`${path}: "${key}" must be an array.`);
  }
  return value as unknown as FloorLayout;
}

export interface LazyMall {
  map: MapData;
  graph: GraphData;
  /** The raw landmarks file, validated by the caller that uses it. */
  landmarks: unknown;
  stores: unknown;
}

let cached: Promise<LazyMall> | undefined;

/** Loads the mall once. A failure is not cached, so a retry loads again. */
export function loadLazyMall(): Promise<LazyMall> {
  cached ??= (async () => {
    const [floors, stores, graph, landmarks, ...layouts] = await Promise.all([
      read(`${DIR}/floors.json`),
      read(`${DIR}/stores.json`),
      read(`${DIR}/graph.json`),
      read(`${DIR}/landmarks.json`),
      ...FLOOR_ORDER.map((f) => read(`${DIR}/layout/${f}.json`)),
    ]);
    let graphData = graph as GraphData;
    // Build-time constant: this branch and the seam module are removed from the production build.
    if (import.meta.env.MODE === 'gallery') {
      const seam = await import('./test-seam');
      graphData = seam.applyTestPatch(graphData, seam.requestedTestPatch());
    }
    const map = buildMapData({
      floors: floors as FloorsInput,
      layouts: layouts.map((l, i) => asLayout(l, `layout/${FLOOR_ORDER[i] ?? '?'}.json`)),
      stores: stores as StoresInput,
      graph: graphData,
    });
    return { map, graph: graphData, landmarks, stores };
  })().catch((error: unknown) => {
    cached = undefined;
    throw error;
  });
  return cached;
}
