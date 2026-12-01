// Pure: turns an engine Route into one polyline per floor plus floor-change points.
import type { Route } from '../../../domain/routing';
import type { FloorId, MapNode, Point } from './types';

export interface RoutePolyline {
  floor: FloorId;
  points: Point[];
  /** True when this polyline ends the whole route (the arrow goes here). */
  isFinal: boolean;
}

export interface FloorChange {
  connectorId: string;
  type: 'LIFT' | 'ESC' | 'STAIR';
  fromFloor: FloorId;
  toFloor: FloorId;
  from: Point;
  to: Point;
}

export interface RouteGeometry {
  polylines: RoutePolyline[];
  floorChanges: FloorChange[];
  /** Node IDs the route mentions that the map data does not know. Empty for consistent data. */
  missingNodeIds: string[];
}

export const EMPTY_ROUTE_GEOMETRY: RouteGeometry = { polylines: [], floorChanges: [], missingNodeIds: [] };

export function buildRouteGeometry(route: Route | undefined, nodes: Readonly<Record<string, MapNode>>): RouteGeometry {
  if (route === undefined) return EMPTY_ROUTE_GEOMETRY;
  const polylines: RoutePolyline[] = [];
  const floorChanges: FloorChange[] = [];
  const missing = new Set<string>();
  let current: RoutePolyline | undefined;

  const lookup = (id: string): MapNode | undefined => {
    const n = nodes[id];
    if (n === undefined) missing.add(id);
    return n;
  };
  const push = (node: MapNode) => {
    if (current === undefined || current.floor !== node.floor) {
      current = { floor: node.floor, points: [], isFinal: false };
      polylines.push(current);
    }
    const last = current.points[current.points.length - 1];
    if (last === undefined || last.x !== node.x || last.y !== node.y) current.points.push({ x: node.x, y: node.y });
  };

  for (const leg of route.legs) {
    for (const step of leg.steps) {
      const from = lookup(step.from);
      const to = lookup(step.to);
      if (from === undefined || to === undefined) continue;
      if (step.type === 'WALK') {
        push(from);
        push(to);
      } else {
        push(from);
        floorChanges.push({
          connectorId: step.id,
          type: step.type,
          fromFloor: from.floor,
          toFloor: to.floor,
          from: { x: from.x, y: from.y },
          to: { x: to.x, y: to.y },
        });
        // The next walk step starts a new polyline on the other floor.
        current = undefined;
        push(to);
      }
    }
  }
  const lastLine = polylines[polylines.length - 1];
  if (lastLine !== undefined) lastLine.isFinal = true;
  // A one-point polyline (a connector arrival with no walk after it) draws nothing.
  const drawable = polylines.filter((p) => p.points.length >= 2 || p.isFinal);
  return { polylines: drawable, floorChanges, missingNodeIds: [...missing] };
}

export function routePointCount(geometry: RouteGeometry, floor: FloorId): number {
  return geometry.polylines.filter((p) => p.floor === floor).reduce((sum, p) => sum + p.points.length, 0);
}

export function routeFloors(geometry: RouteGeometry): FloorId[] {
  return [...new Set(geometry.polylines.map((p) => p.floor))];
}
