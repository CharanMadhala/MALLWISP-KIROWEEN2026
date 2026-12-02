import type { CameraPose } from './three/camera-state';

/** Eased pan and zoom to the active floor or route takes 400 to 600 ms. */
export const CAMERA_EASE_MS = 500;
export const CAMERA_EASE_MIN_MS = 400;
export const CAMERA_EASE_MAX_MS = 600;

export function easeInOutCubic(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
}

/** 0 to 1 progress of a tween that began at `start`. */
export function tweenProgress(now: number, start: number, durationMs: number = CAMERA_EASE_MS): number {
  return Math.min(1, Math.max(0, (now - start) / durationMs));
}

/** Straight interpolation of every pose field; the caller applies the easing to `t`. */
export function lerpPose(a: CameraPose, b: CameraPose, t: number): CameraPose {
  const mix = (from: number, to: number) => from + (to - from) * t;
  return { x: mix(a.x, b.x), z: mix(a.z, b.z), floorY: mix(a.floorY, b.floorY), yaw: mix(a.yaw, b.yaw), distance: mix(a.distance, b.distance) };
}

/** The pose at `now` for a tween from `from` to `to`. */
export function easedPose(from: CameraPose, to: CameraPose, now: number, start: number, durationMs: number = CAMERA_EASE_MS): CameraPose {
  return lerpPose(from, to, easeInOutCubic(tweenProgress(now, start, durationMs)));
}
