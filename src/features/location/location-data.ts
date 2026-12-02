import { z } from 'zod';
import { buildLocationIndex } from '../../domain/location';
import type { LocationIndex, LocationSource } from '../../domain/location';
import type { SnapNode } from '../../domain/location';
import { loadLazyMall } from '../navigation/map/load-lazy-map-data';
import type { LazyMall } from '../navigation/map/load-lazy-map-data';

z.config({ jitless: true });

const LandmarkSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  name: z.string().min(1),
  floor: z.string().min(1),
  x: z.number(),
  y: z.number(),
  nodeId: z.string().min(1),
  routable: z.boolean(),
  aliases: z.array(z.string()),
  description: z.string(),
});
const LandmarksFile = z.object({ landmarks: z.array(LandmarkSchema).min(1) });
const StoresFile = z.object({
  stores: z.array(z.object({ id: z.string().min(1), name: z.string().min(1), floor: z.string().min(1), description: z.string().optional() })).min(1),
});

export interface LocationData {
  mall: LazyMall;
  index: LocationIndex;
  snapNodes: SnapNode[];
}

/** Builds the location index from raw files. Anything malformed throws. */
export function buildLocationData(mall: LazyMall): LocationData {
  const landmarks = LandmarksFile.parse(mall.landmarks).landmarks;
  const stores = StoresFile.parse(mall.stores).stores;
  const source: LocationSource = {
    landmarks,
    stores,
    places: mall.graph.places.map((p) => ({ id: p.id, nodeId: p.nodeId, x: p.x, y: p.y })),
    floors: mall.map.floors.map((f) => ({ id: f.id, name: f.name, shortName: f.shortName })),
  };
  const snapNodes: SnapNode[] = mall.graph.nodes.map((n) => ({ id: n.id, floor: n.floor, x: n.x, y: n.y, kind: n.kind }));
  return { mall, index: buildLocationIndex(source), snapNodes };
}

export async function loadLocationData(): Promise<LocationData> {
  return buildLocationData(await loadLazyMall());
}
