import { describe, expect, it } from 'vitest';

import { ELEVATION_DEG, MAX_YAW_RAD, MIN_DISTANCE_M, cameraPosition, clampPose, defaultDistance, fitDistance } from './camera-state';

const extent = { widthM: 140, depthM: 90 };

describe('camera state', () => {
  it('elevation is inside the 35 to 45 degree range', () => {
    expect(ELEVATION_DEG).toBeGreaterThanOrEqual(35);
    expect(ELEVATION_DEG).toBeLessThanOrEqual(45);
  });
  it('places the camera south of and above the target', () => {
    const [x, y, z] = cameraPosition({ x: 70, z: 45, floorY: 10, yaw: 0, distance: 100 });
    expect(x).toBeCloseTo(70, 6);
    expect(z).toBeGreaterThan(45);
    expect(Math.atan2(y - 10, z - 45) * (180 / Math.PI)).toBeCloseTo(ELEVATION_DEG, 6);
  });
  it('clamps pan, rotate and zoom', () => {
    const p = clampPose({ x: -9, z: 900, floorY: 0, yaw: 5, distance: 1 }, extent, 300);
    expect(p).toEqual({ x: 0, z: 90, floorY: 0, yaw: MAX_YAW_RAD, distance: MIN_DISTANCE_M });
    expect(clampPose({ x: 1, z: 1, floorY: 0, yaw: -5, distance: 9999 }, extent, 300)).toMatchObject({ yaw: -MAX_YAW_RAD, distance: 300 });
  });
  it('fit distance grows when the viewport is narrower; portrait opens closer', () => {
    expect(fitDistance(0.46, 40, extent)).toBeGreaterThan(fitDistance(2, 40, extent));
    expect(defaultDistance(400, 0.46)).toBeLessThan(400);
    expect(defaultDistance(100, 2)).toBe(100);
  });
});
