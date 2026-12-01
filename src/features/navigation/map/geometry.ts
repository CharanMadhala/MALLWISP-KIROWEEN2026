// Pure geometry builder: a floor layout in, plain shapes out. No Three.js, no WebGL (requirement 2.3).
// Plan coordinates are metres, x east, y south, as in mall-data.md section 6A.
import type { FloorId, FloorLayout, MapHeights, Point, RectM } from './types';

export const WALL_THICKNESS_M = 0.4;
export const SHELL_THICKNESS_M = 0.6;
export const DOOR_WIDTH_M = 3;
export const FIRE_CORE_HEIGHT_M = 4;
export const PILLAR_RADIUS_M = 0.5;

export type FacilityKind = 'lift' | 'escalator' | 'stairs' | 'toilets' | 'seating' | 'food' | 'entrance' | 'fire-exit';

const FACILITY_BY_TYPE: Readonly<Record<string, FacilityKind>> = {
  LIFT: 'lift',
  ESC: 'escalator',
  STAIR: 'stairs',
  WC: 'toilets',
  SEAT: 'seating',
  FOOD: 'food',
  ENT: 'entrance',
  EXIT: 'fire-exit',
  FSTAIR: 'fire-exit',
};

export interface WallBox extends RectM {
  height: number;
  kind: 'partition' | 'shell';
}

export interface CorridorSegment {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
}

export interface FacilityGeometry {
  id: string;
  kind: FacilityKind;
  name: string;
  at: Point;
  rect?: RectM;
  /** Fire exits and fire stairs are safety information only and are never routed. */
  safety: boolean;
}

export interface FloorGeometry {
  floor: FloorId;
  extent: RectM;
  /** The floor slab is the extent minus the atrium voids. */
  slabHoles: RectM[];
  corridors: CorridorSegment[];
  units: { id: string; rect: RectM; entrance: Point }[];
  gardens: { id: string; rect: RectM }[];
  voids: { id: string; rect: RectM }[];
  fireCores: { id: string; rect: RectM; height: number }[];
  walls: WallBox[];
  facilities: FacilityGeometry[];
  pillars: { id: string; at: Point }[];
}

export interface GeometryContext {
  extent: { widthM: number; depthM: number };
  heights: MapHeights;
}

type Edge = 'north' | 'south' | 'west' | 'east';

function nearestEdge(rect: RectM, p: Point): Edge {
  const d: [Edge, number][] = [
    ['north', Math.abs(p.y - rect.y)],
    ['south', Math.abs(p.y - (rect.y + rect.h))],
    ['west', Math.abs(p.x - rect.x)],
    ['east', Math.abs(p.x - (rect.x + rect.w))],
  ];
  d.sort((a, b) => a[1] - b[1]);
  return d[0]?.[0] ?? 'south';
}

/** Splits [from, to] around a door centred at `at`. Pieces shorter than 5 cm are dropped. */
function splitAroundDoor(from: number, to: number, at: number): [number, number][] {
  const g0 = Math.max(from, at - DOOR_WIDTH_M / 2);
  const g1 = Math.min(to, at + DOOR_WIDTH_M / 2);
  const out: [number, number][] = [];
  if (g0 - from > 0.05) out.push([from, g0]);
  if (to - g1 > 0.05) out.push([g1, to]);
  return out;
}

function partitionWalls(rect: RectM, entrance: Point, height: number): WallBox[] {
  const t = WALL_THICKNESS_M;
  const door = nearestEdge(rect, entrance);
  const walls: WallBox[] = [];
  const add = (x: number, y: number, w: number, h: number) => walls.push({ x, y, w, h, height, kind: 'partition' });
  const horizontal = (edge: 'north' | 'south') => {
    const y = edge === 'north' ? rect.y : rect.y + rect.h - t;
    const pieces: [number, number][] =
      door === edge ? splitAroundDoor(rect.x, rect.x + rect.w, entrance.x) : [[rect.x, rect.x + rect.w]];
    for (const [a, b] of pieces) add(a, y, b - a, t);
  };
  const vertical = (edge: 'west' | 'east') => {
    const x = edge === 'west' ? rect.x : rect.x + rect.w - t;
    const pieces: [number, number][] =
      door === edge ? splitAroundDoor(rect.y + t, rect.y + rect.h - t, entrance.y) : [[rect.y + t, rect.y + rect.h - t]];
    for (const [a, b] of pieces) add(x, a, t, b - a);
  };
  horizontal('north');
  horizontal('south');
  vertical('west');
  vertical('east');
  return walls;
}

function shellWalls(extent: RectM, height: number): WallBox[] {
  const t = SHELL_THICKNESS_M;
  const box = (x: number, y: number, w: number, h: number): WallBox => ({ x, y, w, h, height, kind: 'shell' });
  return [
    box(extent.x, extent.y, extent.w, t),
    box(extent.x, extent.y + extent.h - t, extent.w, t),
    box(extent.x, extent.y + t, t, extent.h - 2 * t),
    box(extent.x + extent.w - t, extent.y + t, t, extent.h - 2 * t),
  ];
}

export function buildFloorGeometry(layout: FloorLayout, ctx: GeometryContext): FloorGeometry {
  const extent: RectM = { x: 0, y: 0, w: ctx.extent.widthM, h: ctx.extent.depthM };
  const corridors: CorridorSegment[] = [];
  for (const c of layout.corridors) {
    for (let i = 0; i + 1 < c.points.length; i += 1) {
      const a = c.points[i];
      const b = c.points[i + 1];
      if (a === undefined || b === undefined) continue;
      corridors.push({ id: c.id, x1: a[0], y1: a[1], x2: b[0], y2: b[1], width: c.widthM });
    }
  }
  const walls: WallBox[] = [...shellWalls(extent, ctx.heights.shellWallM)];
  for (const u of layout.units) walls.push(...partitionWalls(u.rect, u.entrance, ctx.heights.partitionWallM));
  const facilities: FacilityGeometry[] = [];
  for (const l of layout.landmarks) {
    const kind = FACILITY_BY_TYPE[l.type];
    if (kind === undefined) continue;
    const f: FacilityGeometry = { id: l.id, kind, name: l.name, at: l.at, safety: kind === 'fire-exit' };
    if (l.rect !== undefined) f.rect = l.rect;
    facilities.push(f);
  }
  return {
    floor: layout.floor,
    extent,
    slabHoles: layout.voids.map((v) => v.rect),
    corridors,
    units: layout.units.map((u) => ({ id: u.id, rect: u.rect, entrance: u.entrance })),
    gardens: layout.gardens.map((g) => ({ id: g.id, rect: g.rect })),
    voids: layout.voids.map((v) => ({ id: v.id, rect: v.rect })),
    fireCores: layout.fireCores.map((f) => ({ id: f.id, rect: f.rect, height: FIRE_CORE_HEIGHT_M })),
    walls,
    facilities,
    pillars: layout.pillars.map((p) => ({ id: `${p.col}${p.row}`, at: p.at })),
  };
}
