import { describe, expect, it } from 'vitest';

import { cutoutConfig } from './config.ts';
import { POSE_NAMES, assertInside, parseConfig } from './config-schema.ts';

const base = {
  version: 1,
  originalsDir: 'a',
  outDir: 'b',
  matte: { tLow: 12, tHigh: 40 },
  poses: [
    {
      pose: 'thinking',
      source: 'x.jpeg',
      crop: { x: 0, y: 0, w: 10, h: 10 },
      sizes: [256, 'native'],
      alt: 'Bix thinking',
      meaning: 'Processing',
    },
  ],
};

describe('bix cutout config', () => {
  it('the real config covers all eight poses exactly once', () => {
    expect(cutoutConfig.poses.map((p) => p.pose).sort()).toEqual([...POSE_NAMES].sort());
  });

  it('accepts a minimal valid config and applies defaults', () => {
    const cfg = parseConfig(base);
    expect(cfg.poses[0]?.keep).toBe('largest');
    expect(cfg.poses[0]?.erase).toEqual([]);
  });

  it('rejects duplicate pose names', () => {
    const dup = { ...base, poses: [base.poses[0], base.poses[0]] };
    expect(() => parseConfig(dup)).toThrow(/duplicate pose/);
  });

  it('rejects duplicate sizes, empty alt text and bad sizes', () => {
    const p = base.poses[0] as (typeof base.poses)[number];
    expect(() => parseConfig({ ...base, poses: [{ ...p, sizes: [256, 256] }] })).toThrow(/duplicate size/);
    expect(() => parseConfig({ ...base, poses: [{ ...p, alt: '' }] })).toThrow();
    expect(() => parseConfig({ ...base, poses: [{ ...p, sizes: [-1] }] })).toThrow();
  });

  it('rejects an unknown pose name and a matte whose low threshold is not below the high one', () => {
    const p = base.poses[0] as (typeof base.poses)[number];
    expect(() => parseConfig({ ...base, poses: [{ ...p, pose: 'dancing' }] })).toThrow();
    expect(() => parseConfig({ ...base, matte: { tLow: 40, tHigh: 12 } })).toThrow(/tLow/);
  });

  it('flags a crop outside its source', () => {
    expect(() => assertInside('t', { x: 0, y: 0, w: 10, h: 10 }, 10, 10)).not.toThrow();
    expect(() => assertInside('t', { x: 5, y: 0, w: 10, h: 10 }, 10, 10)).toThrow(/outside/);
  });
});
