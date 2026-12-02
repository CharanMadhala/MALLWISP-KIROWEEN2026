import { describe, expect, it } from 'vitest';
import { CAMERA_EASE_MAX_MS, CAMERA_EASE_MIN_MS, CAMERA_EASE_MS, easeInOutCubic, easedPose, lerpPose, tweenProgress } from './camera-ease';

const a = { x: 0, z: 0, floorY: 0, yaw: 0, distance: 100 };
const b = { x: 40, z: 20, floorY: 5, yaw: 0.2, distance: 50 };

describe('camera ease', () => {
  it('lasts 400 to 600 ms', () => {
    expect(CAMERA_EASE_MS).toBeGreaterThanOrEqual(CAMERA_EASE_MIN_MS);
    expect(CAMERA_EASE_MS).toBeLessThanOrEqual(CAMERA_EASE_MAX_MS);
  });
  it('eases in and out', () => {
    expect(easeInOutCubic(0)).toBe(0);
    expect(easeInOutCubic(1)).toBe(1);
    expect(easeInOutCubic(0.5)).toBeCloseTo(0.5);
    expect(easeInOutCubic(0.2)).toBeLessThan(0.2);
    expect(easeInOutCubic(0.8)).toBeGreaterThan(0.8);
    expect(easeInOutCubic(0.25)).toBeCloseTo(0.0625);
    expect(easeInOutCubic(0.75)).toBeCloseTo(0.9375);
  });
  it('reports progress between 0 and 1', () => {
    expect(tweenProgress(1000, 1000)).toBe(0);
    expect(tweenProgress(1250, 1000, 500)).toBe(0.5);
    expect(tweenProgress(9000, 1000, 500)).toBe(1);
    expect(tweenProgress(0, 1000, 500)).toBe(0);
  });
  it('interpolates every pose field', () => {
    expect(lerpPose(a, b, 0)).toEqual(a);
    expect(lerpPose(a, b, 1)).toEqual(b);
    expect(lerpPose(a, b, 0.5)).toEqual({ x: 20, z: 10, floorY: 2.5, yaw: 0.1, distance: 75 });
  });
  it('starts at the old pose and ends exactly on the target', () => {
    expect(easedPose(a, b, 1000, 1000)).toEqual(a);
    expect(easedPose(a, b, 1000 + CAMERA_EASE_MS, 1000)).toEqual(b);
    const mid = easedPose(a, b, 1000 + CAMERA_EASE_MS / 2, 1000);
    expect(mid.x).toBeCloseTo(20);
  });
});
