import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { stepStateFor } from './journeyStepState';

describe('stepStateFor', () => {
  // Feature: s0b-tokens-shell, Property 2: Journey step state is a correct three-way partition
  it('returns done, current or upcoming exactly by comparison', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 7 }), fc.integer({ min: 1, max: 7 }), (current, position) => {
        const state = stepStateFor(current, position);
        expect(['done', 'current', 'upcoming']).toContain(state);
        expect(state === 'done').toBe(position < current);
        expect(state === 'current').toBe(position === current);
        expect(state === 'upcoming').toBe(position > current);
      }),
      { numRuns: 200 },
    );
  });

  it('marks step 3 of 7 correctly', () => {
    expect([1, 2, 3, 4, 5, 6, 7].map((p) => stepStateFor(3, p))).toEqual([
      'done',
      'done',
      'current',
      'upcoming',
      'upcoming',
      'upcoming',
      'upcoming',
    ]);
  });

  it('marks every step upcoming at step 0', () => {
    expect([1, 2, 3, 4, 5, 6, 7].every((p) => stepStateFor(0, p) === 'upcoming')).toBe(true);
  });
});
