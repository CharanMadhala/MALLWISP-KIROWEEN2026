import { describe, expect, it } from 'vitest';
import { HOP_HEIGHT_M, PULSE_GAIN, easeInOutCubic, highlightedStep, hopPosition, pulseScale, samePosition } from './checkpoint-motion';

describe('checkpoint motion', () => {
  it('eases from 0 to 1 and is clamped', () => {
    expect(easeInOutCubic(0)).toBe(0);
    expect(easeInOutCubic(1)).toBe(1);
    expect(easeInOutCubic(0.5)).toBeCloseTo(0.5);
    expect(easeInOutCubic(-3)).toBe(0);
    expect(easeInOutCubic(9)).toBe(1);
    expect(easeInOutCubic(0.25)).toBeLessThan(0.25);
  });
  it('hops from the old node to the new one, peaking in the middle and landing exactly', () => {
    const a = [0, 0, 0] as const;
    const b = [10, 0, 4] as const;
    expect(hopPosition(a, b, 0)).toEqual([0, 0, 0]);
    expect(hopPosition(a, b, 1)).toEqual([10, 0, 4]);
    const mid = hopPosition(a, b, 0.5);
    expect(mid[1]).toBeCloseTo(HOP_HEIGHT_M);
    expect(mid[0]).toBeCloseTo(5);
  });
  it('pulses up and returns to normal size', () => {
    expect(pulseScale(0)).toBe(1);
    expect(pulseScale(1)).toBeCloseTo(1);
    expect(pulseScale(0.5)).toBeCloseTo(1 + PULSE_GAIN);
  });
  it('highlights the step at the confirmed count', () => {
    const steps = [{ index: 0 }, { index: 1 }, { index: 2 }];
    expect(highlightedStep(steps, 1)).toEqual({ index: 1 });
    expect(highlightedStep(steps, 3)).toBeUndefined();
  });
  it('compares positions', () => {
    expect(samePosition([1, 2, 3], [1, 2, 3])).toBe(true);
    expect(samePosition([1, 2, 3], [1, 2, 4])).toBe(false);
  });
});
