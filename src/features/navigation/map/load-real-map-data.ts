// Reads data/*.json (bundled by Vite) for the dev page and the tests. Only the dev entry imports this file,
// so the production build never contains the mall data through the map.
import type { GraphData } from '../../../domain/routing';
import { buildMapData } from './map-data';
import type { FloorsInput, StoresInput } from './map-data';
import type { FloorLayout, MapData } from './types';

const files = import.meta.glob<unknown>(
  [
    '/data/mall/hollow-moon/{floors,stores,graph}.json',
    '/data/mall/hollow-moon/layout/*.json',
    '/data/fixtures/valid/layout-mini.json',
  ],
  { eager: true, import: 'default' },
);

const DIR = '/data/mall/hollow-moon';

function file(path: string): unknown {
  const value = files[path];
  if (value === undefined) throw new Error(`Map data file missing: ${path}`);
  return value;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Light structural check of a layout file. The full schema check is `npm run validate:data`. */
function asLayout(value: unknown, path: string): FloorLayout {
  if (!isObject(value) || typeof value['floor'] !== 'string') throw new Error(`${path} is not a layout file.`);
  for (const key of ['corridors', 'voids', 'gardens', 'fireCores', 'units', 'landmarks', 'pillars']) {
    if (!Array.isArray(value[key])) throw new Error(`${path}: "${key}" must be an array.`);
  }
  return value as unknown as FloorLayout;
}

export const REAL_FLOOR_ORDER = ['LGF', 'UGF', 'FF', 'SF', 'TF'] as const;

export function loadGraphData(): GraphData {
  return file(`${DIR}/graph.json`) as GraphData;
}

export function loadRealMapData(): MapData {
  const floors = file(`${DIR}/floors.json`) as FloorsInput;
  const layouts = REAL_FLOOR_ORDER.map((f) => asLayout(file(`${DIR}/layout/${f}.json`), `layout/${f}.json`));
  return buildMapData({
    floors,
    layouts,
    stores: file(`${DIR}/stores.json`) as StoresInput,
    graph: loadGraphData(),
  });
}

/** The second layout (data/fixtures/valid/layout-mini.json): one floor, two stores, no stores.json names. */
export function loadFixtureMapData(): MapData {
  const floors = file(`${DIR}/floors.json`) as FloorsInput;
  const mini = asLayout(file('/data/fixtures/valid/layout-mini.json'), 'layout-mini.json');
  return buildMapData({
    floors: { ...floors, floors: floors.floors.filter((f) => f.id === mini.floor) },
    layouts: [mini],
    stores: { stores: [] },
    graph: { nodes: [] },
  });
}
