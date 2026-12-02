import { describe, expect, it } from 'vitest';
import { MAX_TAP_LABEL_M, nearestName } from './tap-label';

const places = [
  { name: 'Near Cafe', floor: 'UGF', x: 10, y: 10 },
  { name: 'Far Shop', floor: 'UGF', x: 50, y: 10 },
  { name: 'Other Floor Shop', floor: 'FF', x: 11, y: 10 },
];

describe('nearestName', () => {
  it('returns the closest place on the same floor', () => {
    expect(nearestName(places, 'UGF', 12, 10)).toBe('Near Cafe');
    expect(nearestName(places, 'UGF', 48, 10)).toBe('Far Shop');
  });
  it('ignores places on other floors', () => {
    expect(nearestName(places, 'FF', 11, 10)).toBe('Other Floor Shop');
    expect(nearestName(places, 'SF', 11, 10)).toBeUndefined();
  });
  it('accepts exactly the cap and rejects just beyond it', () => {
    expect(nearestName(places, 'UGF', 10 + MAX_TAP_LABEL_M, 10)).toBe('Near Cafe');
    expect(nearestName(places, 'UGF', 10 + MAX_TAP_LABEL_M + 0.1, 10)).toBeUndefined();
  });
  it('returns undefined with no places', () => {
    expect(nearestName([], 'UGF', 0, 0)).toBeUndefined();
  });
});
