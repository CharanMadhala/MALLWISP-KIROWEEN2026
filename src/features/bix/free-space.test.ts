import { describe, expect, it } from 'vitest';

import { candidateSlots, intersects, pickSlot } from './free-space';

const viewport = { width: 1000, height: 800 };
const size = { width: 100, height: 90 };

describe('intersects', () => {
  it('detects overlap, touching edges and margin', () => {
    const a = { x: 0, y: 0, width: 10, height: 10 };
    expect(intersects(a, { x: 5, y: 5, width: 10, height: 10 })).toBe(true);
    expect(intersects(a, { x: 10, y: 0, width: 10, height: 10 })).toBe(false);
    expect(intersects(a, { x: 12, y: 0, width: 10, height: 10 }, 4)).toBe(true);
    expect(intersects(a, { x: 20, y: 20, width: 5, height: 5 }, 4)).toBe(false);
  });
});

describe('candidateSlots', () => {
  it('gives four corners on a phone and two edge spots more elsewhere, inside the viewport', () => {
    expect(candidateSlots(viewport, size, true).map((s) => s.id)).toEqual(['bottom-right', 'bottom-left', 'top-right', 'top-left']);
    const wide = candidateSlots(viewport, size, false);
    expect(wide.map((s) => s.id)).toEqual(['bottom-right', 'bottom-left', 'top-right', 'top-left', 'right-middle', 'left-middle']);
    for (const slot of wide) {
      expect(slot.rect.x).toBeGreaterThanOrEqual(8);
      expect(slot.rect.y).toBeGreaterThanOrEqual(8);
      expect(slot.rect.x + slot.rect.width).toBeLessThanOrEqual(viewport.width);
      expect(slot.rect.y + slot.rect.height).toBeLessThanOrEqual(viewport.height);
    }
  });
});

describe('pickSlot', () => {
  const slots = candidateSlots(viewport, size, false);
  const rectOf = (index: number) => slots[index]?.rect ?? { x: 0, y: 0, width: 0, height: 0 };
  it('takes the first free slot', () => {
    expect(pickSlot(slots, [])?.id).toBe('bottom-right');
  });
  it('skips slots that touch a control', () => {
    const control = rectOf(0);
    expect(pickSlot(slots, [control])?.id).toBe('bottom-left');
  });
  it('keeps the current slot while it is free (no jumping)', () => {
    expect(pickSlot(slots, [], 'top-left')?.id).toBe('top-left');
    expect(pickSlot(slots, [rectOf(3)], 'top-left')?.id).toBe('bottom-right');
  });
  it('returns null when every slot is blocked', () => {
    expect(pickSlot(slots, [{ x: 0, y: 0, width: 1000, height: 800 }])).toBeNull();
  });
});
