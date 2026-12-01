import { describe, expect, it } from 'vitest';

import { FRAME_PROBE_LIMIT_MS, checkWebGl2, decideRenderer, median, probeFrameTime } from './capability';

describe('checkWebGl2', () => {
  it('ok with a live context', () => {
    expect(checkWebGl2(() => ({ getContext: () => ({ isContextLost: () => false }) }))).toEqual({ ok: true });
  });
  it('no-webgl2 when getContext returns null', () => {
    expect(checkWebGl2(() => ({ getContext: () => null }))).toEqual({ ok: false, reason: 'no-webgl2' });
  });
  it('no-webgl2 when getContext throws', () => {
    expect(
      checkWebGl2(() => ({
        getContext: () => {
          throw new Error('blocked');
        },
      })),
    ).toEqual({ ok: false, reason: 'no-webgl2' });
  });
  it('no-webgl2 when there is no canvas', () => {
    expect(checkWebGl2(() => null)).toEqual({ ok: false, reason: 'no-webgl2' });
  });
  it('context-lost', () => {
    expect(checkWebGl2(() => ({ getContext: () => ({ isContextLost: () => true }) }))).toEqual({ ok: false, reason: 'context-lost' });
  });
});

describe('frame probe and decision', () => {
  it('median of odd, even and empty lists', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
    expect(median([])).toBe(0);
  });
  it('probeFrameTime uses the sampler', () => {
    expect(probeFrameTime(() => [10, 12, 100, 11, 13])).toBe(12);
  });
  it('webgl when capable and fast, or when no probe yet', () => {
    expect(decideRenderer({ ok: true })).toBe('webgl');
    expect(decideRenderer({ ok: true }, FRAME_PROBE_LIMIT_MS)).toBe('webgl');
  });
  it('fallback when slow, or incapable', () => {
    expect(decideRenderer({ ok: true }, FRAME_PROBE_LIMIT_MS + 1)).toBe('fallback');
    expect(decideRenderer({ ok: false, reason: 'no-webgl2' }, 5)).toBe('fallback');
    expect(decideRenderer({ ok: false, reason: 'context-lost' })).toBe('fallback');
  });
});
