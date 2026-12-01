// Pure: builds MapData from already parsed data files. No JSON import happens here.
import type { FloorId, FloorLayout, MapData, MapFloor, MapHeights, MapNode, MapStoreInfo } from './types';

export interface FloorsInput {
  extent: { widthM: number; depthM: number };
  heights: MapHeights;
  floors: MapFloor[];
}

export interface StoresInput {
  stores: { id: string; name: string; categoryGroup: string }[];
}

export interface GraphInput {
  nodes: { id: string; floor: string; x: number; y: number }[];
}

export interface MapDataInput {
  floors: FloorsInput;
  layouts: FloorLayout[];
  stores: StoresInput;
  graph: GraphInput;
}

/** Throws when a floor has no layout or a layout names an unknown floor: the dataset is inconsistent. */
export function buildMapData(input: MapDataInput): MapData {
  const floors = [...input.floors.floors].sort((a, b) => a.order - b.order);
  const layouts: Record<FloorId, FloorLayout> = {};
  for (const layout of input.layouts) {
    if (!floors.some((f) => f.id === layout.floor)) throw new Error(`Layout for unknown floor ${layout.floor}.`);
    layouts[layout.floor] = layout;
  }
  for (const floor of floors) {
    if (layouts[floor.id] === undefined) throw new Error(`No layout file for floor ${floor.id}.`);
  }
  const stores: Record<string, MapStoreInfo> = {};
  for (const s of input.stores.stores) stores[s.id] = { id: s.id, name: s.name, group: s.categoryGroup };
  const nodes: Record<string, MapNode> = {};
  for (const n of input.graph.nodes) nodes[n.id] = { id: n.id, floor: n.floor, x: n.x, y: n.y };
  return { floors, extent: input.floors.extent, heights: input.floors.heights, layouts, stores, nodes };
}
