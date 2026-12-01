// Pure: which floors are drawn, how, and what the side view shows.
import { MAP_FADED_OPACITY } from './map-colours';
import type { FloorId, FloorMode, MapFloor } from './types';

export type FloorDetail = 'full' | 'footprint' | 'hidden';

export interface FloorVisibility {
  floor: FloorId;
  detail: FloorDetail;
  opacity: number;
}

export function floorVisibility(floors: readonly MapFloor[], active: FloorId, mode: FloorMode): FloorVisibility[] {
  return floors.map((f) => {
    if (f.id === active) return { floor: f.id, detail: 'full', opacity: 1 };
    if (mode === 'active-only') return { floor: f.id, detail: 'hidden', opacity: 0 };
    return { floor: f.id, detail: 'footprint', opacity: MAP_FADED_OPACITY };
  });
}

export interface SideViewSlab {
  floor: FloorId;
  active: boolean;
  hasStops: boolean;
  opacity: number;
}

export const SIDE_VIEW_REDUCED_OPACITY = 0.55;

/** The side view shows the active floor and floors with selected stores. With no stops selected it shows every floor. */
export function sideViewSlabs(
  floors: readonly MapFloor[],
  active: FloorId,
  stopFloors: readonly FloorId[],
): SideViewSlab[] {
  const withStops = new Set(stopFloors);
  const shown = floors.filter((f) => f.id === active || withStops.has(f.id) || withStops.size === 0);
  return shown.map((f) => ({
    floor: f.id,
    active: f.id === active,
    hasStops: withStops.has(f.id),
    opacity: f.id === active ? 1 : SIDE_VIEW_REDUCED_OPACITY,
  }));
}
