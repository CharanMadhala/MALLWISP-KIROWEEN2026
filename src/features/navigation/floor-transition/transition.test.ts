import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LIFT_HOLD_MS, LIFT_SCENE_MS, transitionDirection, transitionModel } from './transition';

describe('floor transition model', () => {
  it('rises going up and descends going down', () => {
    expect(transitionDirection(0, 2)).toBe('up');
    expect(transitionDirection(3, 1)).toBe('down');
  });
  it('carries both floor names', () => {
    expect(transitionModel({ fromName: 'Lower Ground', toName: 'First Floor', fromOrder: 0, toOrder: 2 })).toEqual({
      fromName: 'Lower Ground',
      toName: 'First Floor',
      direction: 'up',
    });
  });
  it('keeps the scene length in step with the token and holds a little longer', () => {
    expect(readFileSync('src/ui/tokens.css', 'utf8')).toContain(`--motion-lift: ${String(LIFT_SCENE_MS)}ms;`);
    expect(LIFT_HOLD_MS).toBeGreaterThan(LIFT_SCENE_MS);
  });
});
