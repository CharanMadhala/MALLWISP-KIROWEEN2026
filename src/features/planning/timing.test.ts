import { describe, expect, it } from 'vitest';
import { ARRANGING_STAGE, STAGE_MS, STOP_REVEAL_MS, stageDurationMs } from './timing';

describe('planning timing', () => {
  it('every stage but arranging lasts STAGE_MS', () => {
    for (const stage of [0, 2, 3]) expect(stageDurationMs(stage, 5)).toBe(STAGE_MS);
  });

  it('arranging waits for one reveal slot per stop, never less than STAGE_MS', () => {
    expect(stageDurationMs(ARRANGING_STAGE, 0)).toBe(STAGE_MS);
    expect(stageDurationMs(ARRANGING_STAGE, 1)).toBe(Math.max(STAGE_MS, STOP_REVEAL_MS));
    expect(stageDurationMs(ARRANGING_STAGE, 4)).toBe(4 * STOP_REVEAL_MS);
  });

  it('a three-stop trip takes about 5 to 7 seconds in total', () => {
    const total = [0, 1, 2, 3].reduce((sum, stage) => sum + stageDurationMs(stage, 3), 0);
    expect(total).toBeGreaterThanOrEqual(5000);
    expect(total).toBeLessThanOrEqual(7000);
  });
});
