// Shared, mutable view numbers (distance and fit distance). Read every frame by label and perf code, so it is a plain object, not React state.
export interface ViewState {
  distance: number;
  fitDistance: number;
}

export const ELEVATION_DEG = 40;
export const MAX_YAW_RAD = Math.PI / 4;
export const MIN_DISTANCE_M = 22;

export interface CameraPose {
  x: number;
  z: number;
  floorY: number;
  yaw: number;
  distance: number;
}

export function clampPose(p: CameraPose, extent: { widthM: number; depthM: number }, maxDistance: number): CameraPose {
  return {
    x: Math.min(extent.widthM, Math.max(0, p.x)),
    z: Math.min(extent.depthM, Math.max(0, p.z)),
    floorY: p.floorY,
    yaw: Math.min(MAX_YAW_RAD, Math.max(-MAX_YAW_RAD, p.yaw)),
    distance: Math.min(maxDistance, Math.max(MIN_DISTANCE_M, p.distance)),
  };
}

/** Camera position for a pose: south of the target and above it at the three-quarter elevation. */
export function cameraPosition(p: CameraPose): [number, number, number] {
  const el = (ELEVATION_DEG * Math.PI) / 180;
  const flat = Math.cos(el) * p.distance;
  return [p.x + Math.sin(p.yaw) * flat, p.floorY + Math.sin(el) * p.distance, p.z + Math.cos(p.yaw) * flat];
}

/** Distance at which the whole floor fits the viewport. */
export function fitDistance(aspect: number, fovDeg: number, extent: { widthM: number; depthM: number }): number {
  const t = Math.tan((fovDeg * Math.PI) / 360);
  const el = (ELEVATION_DEG * Math.PI) / 180;
  const byWidth = (extent.widthM * 1.1) / 2 / (t * aspect);
  const byDepth = (extent.depthM * Math.sin(el) * 1.75) / 2 / t;
  return Math.max(byWidth, byDepth);
}

/** A phone portrait view cannot show the whole width and still read labels, so it opens closer and pans. */
export function defaultDistance(fit: number, aspect: number): number {
  return aspect < 0.8 ? fit * 0.55 : fit;
}

export function nearlyEqual(a: CameraPose, b: CameraPose): boolean {
  return (
    Math.abs(a.x - b.x) < 0.05 &&
    Math.abs(a.z - b.z) < 0.05 &&
    Math.abs(a.floorY - b.floorY) < 0.02 &&
    Math.abs(a.yaw - b.yaw) < 0.002 &&
    Math.abs(a.distance - b.distance) < 0.05
  );
}
