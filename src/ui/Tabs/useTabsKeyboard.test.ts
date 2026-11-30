import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { nextTabIndex } from './useTabsKeyboard';

describe('nextTabIndex', () => {
  // Feature: s0b-tokens-shell, Property 1: Tabs keyboard index always wraps in bounds
  it('stays in bounds and follows the key rules for any length and index', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 50 }),
        fc.nat(),
        fc.constantFrom('ArrowRight', 'ArrowLeft', 'Home', 'End'),
        (length, rawIndex, key) => {
          const current = rawIndex % length;
          const result = nextTabIndex(length, current, key);
          expect(result).toBeGreaterThanOrEqual(0);
          expect(result).toBeLessThanOrEqual(length - 1);
          if (key === 'ArrowRight') expect(result).toBe((current + 1) % length);
          if (key === 'ArrowLeft') expect(result).toBe((current - 1 + length) % length);
          if (key === 'Home') expect(result).toBe(0);
          if (key === 'End') expect(result).toBe(length - 1);
        },
      ),
      { numRuns: 200 },
    );
  });

  it('wraps at both ends of a five tab list', () => {
    expect(nextTabIndex(5, 4, 'ArrowRight')).toBe(0);
    expect(nextTabIndex(5, 0, 'ArrowLeft')).toBe(4);
    expect(nextTabIndex(5, 2, 'Home')).toBe(0);
    expect(nextTabIndex(5, 2, 'End')).toBe(4);
  });

  it('throws when length is below 1', () => {
    expect(() => nextTabIndex(0, 0, 'ArrowRight')).toThrow('length must be at least 1');
  });
});
