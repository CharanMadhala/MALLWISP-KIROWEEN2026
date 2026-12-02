import type { MapMarker } from './types';

/** Pose for the last confirmed position: a still, upright pose approved on night (design 0025 section 3). */
export const BIX_MARKER_POSE = 'friendly-wave' as const;
export const BIX_MARKER_MIN_PX = 32;
export const BIX_MARKER_MAX_PX = 48;
export const BIX_MARKER_TARGET_PX = 40;

/** Clamps the on-screen sprite size to 32 to 48 px (bix.md section 7). */
export function bixMarkerPx(targetPx: number = BIX_MARKER_TARGET_PX): number {
  return Math.min(BIX_MARKER_MAX_PX, Math.max(BIX_MARKER_MIN_PX, targetPx));
}

/** World height in metres that gives `px` screen pixels at the given camera distance and field of view. */
export function worldHeightForPx(px: number, distance: number, fovDeg: number, viewportHeightPx: number): number {
  const visibleWorld = 2 * distance * Math.tan((fovDeg * Math.PI) / 360);
  return (px * visibleWorld) / Math.max(1, viewportHeightPx);
}

/** The one Bix marker of a map (there is only ever one, at the last confirmed node). */
export function bixMarkerOf(markers: readonly MapMarker[]): MapMarker | undefined {
  return markers.find((m) => m.kind === 'bix');
}

/** Alt text for the canvas marker, which has no per-object alt of its own. */
export function bixMarkerText(marker: MapMarker, floorName: string): string {
  return `Bix marks your last confirmed position: ${marker.label ?? floorName}`;
}

/** What the marker draws: nothing while the file loads, the sprite once loaded, the fallback disc only if the file failed. */
export function markerSource(texture: unknown): 'loading' | 'sprite' | 'fallback-disc' {
  if (texture === null) return 'loading';
  return texture === 'failed' ? 'fallback-disc' : 'sprite';
}
