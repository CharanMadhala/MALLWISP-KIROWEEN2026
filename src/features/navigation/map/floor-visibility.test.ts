import { describe, expect, it } from 'vitest';

import { floorVisibility, sideViewSlabs } from './floor-visibility';

const floors = ['LGF', 'UGF', 'FF', 'SF', 'TF'].map((id, order) => ({ id, name: id, shortName: id, order }));

describe('floorVisibility', () => {
  it('stacked: active full, others faded footprints', () => {
    const v = floorVisibility(floors, 'FF', 'stacked');
    expect(v.find((x) => x.floor === 'FF')).toEqual({ floor: 'FF', detail: 'full', opacity: 1 });
    for (const o of v.filter((x) => x.floor !== 'FF')) expect(o).toMatchObject({ detail: 'footprint', opacity: 0.18 });
  });
  it('active-only: others hidden', () => {
    const v = floorVisibility(floors, 'UGF', 'active-only');
    expect(v.filter((x) => x.detail === 'hidden')).toHaveLength(4);
    expect(v.find((x) => x.floor === 'UGF')?.detail).toBe('full');
  });
  it('an unknown active floor leaves every floor faded or hidden', () => {
    expect(floorVisibility(floors, 'XX', 'active-only').every((x) => x.detail === 'hidden')).toBe(true);
  });
});

describe('sideViewSlabs', () => {
  it('shows the active floor and floors with stops, others reduced', () => {
    const s = sideViewSlabs(floors, 'LGF', ['FF', 'SF']);
    expect(s.map((x) => x.floor)).toEqual(['LGF', 'FF', 'SF']);
    expect(s[0]).toMatchObject({ active: true, hasStops: false, opacity: 1 });
    expect(s[1]).toMatchObject({ active: false, hasStops: true });
    expect(s[1]?.opacity).toBeLessThan(1);
  });
  it('keeps the active floor when it has no stops, even if not in the stop list', () => {
    expect(sideViewSlabs(floors, 'TF', ['FF']).map((x) => x.floor)).toEqual(['FF', 'TF']);
  });
  it('shows all floors when nothing is selected', () => {
    expect(sideViewSlabs(floors, 'UGF', [])).toHaveLength(5);
  });
});
