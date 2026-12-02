import { describe, expect, it } from 'vitest';

import { bixMarkerOf, markerSource, bixMarkerPx, bixMarkerText, worldHeightForPx } from './bix-marker';
import type { MapMarker } from './types';

const bix: MapMarker = { id: 'bix', kind: 'bix', floor: 'FF', x: 1, y: 2, label: 'near Nike, First Floor' };

describe('bix marker helpers', () => {
  it('clamps the sprite size to 32 to 48 px', () => {
    expect(bixMarkerPx()).toBe(40);
    expect(bixMarkerPx(10)).toBe(32);
    expect(bixMarkerPx(90)).toBe(48);
  });
  it('converts pixels to world metres from camera distance', () => {
    const a = worldHeightForPx(40, 100, 40, 800);
    expect(worldHeightForPx(40, 200, 40, 800)).toBeCloseTo(a * 2);
    expect(a).toBeGreaterThan(0);
  });
  it('finds the single bix marker and words the alt text', () => {
    const stop: MapMarker = { id: 's', kind: 'destination', floor: 'FF', x: 0, y: 0 };
    expect(bixMarkerOf([stop, bix])).toBe(bix);
    expect(bixMarkerOf([stop])).toBeUndefined();
    expect(bixMarkerText(bix, 'First Floor')).toBe('Bix marks your last confirmed position: near Nike, First Floor');
    expect(bixMarkerText({ id: 'bix', kind: 'bix', floor: 'FF', x: 1, y: 2 }, 'First Floor')).toBe('Bix marks your last confirmed position: First Floor');
  });
  it('shows the fallback disc only when the sprite failed', () => {
    expect(markerSource(null)).toBe('loading');
    expect(markerSource({})).toBe('sprite');
    expect(markerSource('failed')).toBe('fallback-disc');
  });
});
