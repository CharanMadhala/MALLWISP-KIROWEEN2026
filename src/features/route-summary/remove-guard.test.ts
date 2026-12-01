import { describe, expect, it } from 'vitest';
import { canRemoveStop, routedStopCount } from './remove-guard';

describe('remove-stop guard', () => {
  it('counts routed stores when a route exists, even if more stops are remaining', () => {
    expect(routedStopCount(['a', 'b'], 5)).toBe(2);
    expect(routedStopCount([], 3)).toBe(0);
  });
  it('falls back to the remaining stops when there is no route', () => {
    expect(routedStopCount(undefined, 3)).toBe(3);
  });
  it('allows removal only while more than one routed stop remains', () => {
    expect(canRemoveStop(0)).toBe(false);
    expect(canRemoveStop(1)).toBe(false);
    expect(canRemoveStop(2)).toBe(true);
  });
});
