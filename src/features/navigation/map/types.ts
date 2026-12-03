// Public types of the map module. A second renderer (for example the isometric SVG one) implements MapRendererProps.
import type { Route } from '../../../domain/routing';

export type FloorId = string;

export interface Point {
  x: number;
  y: number;
}

export interface RectM extends Point {
  w: number;
  h: number;
}

/** The parts of a layout file (data/mall/hollow-moon/layout/*.json) that the map reads. Metres, x east, y south. */
export interface FloorLayout {
  floor: FloorId;
  corridors: { id: string; name: string; widthM: number; points: [number, number][] }[];
  voids: { id: string; rect: RectM }[];
  gardens: { id: string; name: string; rect: RectM }[];
  fireCores: { id: string; rect: RectM }[];
  units: { id: string; rect: RectM; entrance: Point }[];
  landmarks: { id: string; type: string; name: string; at: Point; rect?: RectM }[];
  pillars: { col: string; row: number; at: Point }[];
}

export interface MapFloor {
  id: FloorId;
  name: string;
  shortName: string;
  order: number;
}

export interface MapStoreInfo {
  id: string;
  name: string;
  /** Category group from stores.json, for example `footwear-sports`. */
  group: string;
}

export interface MapNode {
  id: string;
  floor: FloorId;
  x: number;
  y: number;
}

export interface MapHeights {
  floorToFloorM: number;
  partitionWallM: number;
  shellWallM: number;
}

/** Everything the map needs, built from data files by `buildMapData`. */
export interface MapData {
  floors: MapFloor[];
  extent: { widthM: number; depthM: number };
  heights: MapHeights;
  layouts: Record<FloorId, FloorLayout>;
  stores: Record<string, MapStoreInfo>;
  nodes: Record<string, MapNode>;
}

export type FloorMode = 'stacked' | 'active-only';
export type RendererStatus = 'loading' | 'ready' | 'unavailable';

export type MarkerKind = 'bix' | 'destination' | 'start';

export interface MapMarker {
  id: string;
  kind: MarkerKind;
  floor: FloorId;
  x: number;
  y: number;
  label?: string;
}

/** A camera target: a plan point in metres. A new token moves the camera again to the same point. */
export interface MapFocus {
  token: number;
  x: number;
  y: number;
}

export interface MapRendererProps {
  data: MapData;
  activeFloor: FloorId;
  onActiveFloorChange: (floor: FloorId) => void;
  floorMode: FloorMode;
  route?: Route;
  markers: MapMarker[];
  /** Store IDs that are destinations: highlighted, and other stores are muted while a route exists. */
  selectedStoreIds: string[];
  /** Change the number to reset the camera. */
  cameraResetToken: number;
  reducedMotion: boolean;
  onStatusChange: (status: RendererStatus) => void;
  /** Facility marker kinds to hide on the active floor. Entrances are never hidden. */
  hiddenFacilityKinds?: readonly string[] | undefined;
  /** Change 	oken to ease the camera to a plan point in metres on the active floor (S11: an added stop). */
  focus?: MapFocus | undefined;
  /** When set, a tap or click on the active floor reports the plan point in metres (x east, y south). */
  onFloorPoint?: ((floor: FloorId, point: Point) => void) | undefined;
}
