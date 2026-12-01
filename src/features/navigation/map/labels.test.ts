import { describe, expect, it } from 'vitest';

import { MAX_LABEL_CHARS, labelReadable, labelScope, screenHeightPx, truncateLabel } from './labels';

describe('labels', () => {
  it('keeps short names and collapses whitespace', () => {
    expect(truncateLabel('  Nike   Store ')).toBe('Nike Store');
  });
  it('truncates long names with an ellipsis', () => {
    const t = truncateLabel('The Extraordinarily Long Store Name Of Doom');
    expect(t.endsWith('…')).toBe(true);
    expect(t.length).toBeLessThanOrEqual(MAX_LABEL_CHARS + 1);
  });
  it('does not leave a space before the ellipsis', () => {
    expect(truncateLabel('Aaaaaaaaaaaaaaaaa bbbbbb')).toBe('Aaaaaaaaaaaaaaaaa…');
  });
  it('screen height falls with distance', () => {
    expect(screenHeightPx(3, 100, 40, 800)).toBeGreaterThan(screenHeightPx(3, 200, 40, 800));
    expect(screenHeightPx(2 * 100 * Math.tan(Math.PI * 40 / 360), 100, 40, 800)).toBeCloseTo(800, 6);
  });
  it('readable threshold', () => {
    expect(labelReadable(8.9)).toBe(false);
    expect(labelReadable(9)).toBe(true);
  });
  it('scope by zoom', () => {
    expect(labelScope(50, 100)).toBe('all');
    expect(labelScope(100, 100)).toBe('all');
    expect(labelScope(130, 100)).toBe('selected-only');
    expect(labelScope(170, 100)).toBe('none');
  });
});
