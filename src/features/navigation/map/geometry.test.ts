import { describe, expect, it } from 'vitest';

import { FIRE_CORE_HEIGHT_M, SHELL_THICKNESS_M, WALL_THICKNESS_M, buildFloorGeometry } from './geometry';
import { loadFixtureMapData, loadRealMapData } from './load-real-map-data';
import type { FloorLayout } from './types';

const real = loadRealMapData();
const fixture = loadFixtureMapData();
const ctx = { extent: real.extent, heights: real.heights };

describe('buildFloorGeometry on the real layouts', () => {
  for (const floor of real.floors) {
    const layout = real.layouts[floor.id];
    it(`${floor.id}: counts match the layout`, () => {
      if (layout === undefined) throw new Error('missing layout');
      const g = buildFloorGeometry(layout, ctx);
      expect(g.floor).toBe(floor.id);
      expect(g.corridors).toHaveLength(layout.corridors.reduce((n, c) => n + c.points.length - 1, 0));
      expect(g.units).toHaveLength(layout.units.length);
      expect(g.voids).toHaveLength(layout.voids.length);
      expect(g.slabHoles).toEqual(layout.voids.map((v) => v.rect));
      expect(g.gardens).toHaveLength(layout.gardens.length);
      expect(g.fireCores).toHaveLength(layout.fireCores.length);
      expect(g.pillars).toHaveLength(layout.pillars.length);
      const partitions = g.walls.filter((w) => w.kind === 'partition');
      // Each unit has 4 edges, one of them split by a door gap into 1 or 2 pieces.
      expect(partitions.length).toBeGreaterThanOrEqual(layout.units.length * 4);
      expect(partitions.length).toBeLessThanOrEqual(layout.units.length * 5);
      expect(g.walls.filter((w) => w.kind === 'shell')).toHaveLength(4);
    });
  }

  it('uses the heights from floors.json', () => {
    const layout = real.layouts['FF'];
    if (layout === undefined) throw new Error('missing layout');
    const g = buildFloorGeometry(layout, ctx);
    expect(new Set(g.walls.filter((w) => w.kind === 'partition').map((w) => w.height))).toEqual(new Set([3]));
    expect(new Set(g.walls.filter((w) => w.kind === 'shell').map((w) => w.height))).toEqual(new Set([4]));
    expect(g.fireCores.every((f) => f.height === FIRE_CORE_HEIGHT_M)).toBe(true);
  });

  it('keeps every wall and facility inside the floor extent', () => {
    for (const floor of real.floors) {
      const layout = real.layouts[floor.id];
      if (layout === undefined) throw new Error('missing layout');
      const g = buildFloorGeometry(layout, ctx);
      for (const w of g.walls) {
        expect(w.x).toBeGreaterThanOrEqual(0);
        expect(w.y).toBeGreaterThanOrEqual(0);
        expect(w.x + w.w).toBeLessThanOrEqual(real.extent.widthM + 1e-9);
        expect(w.y + w.h).toBeLessThanOrEqual(real.extent.depthM + 1e-9);
      }
    }
  });

  it('marks fire exits and fire stairs as safety and never builds an ATRIUM or BRIDGE marker', () => {
    const layout = real.layouts['UGF'];
    if (layout === undefined) throw new Error('missing layout');
    const g = buildFloorGeometry(layout, ctx);
    expect(g.facilities.some((f) => f.safety)).toBe(true);
    expect(g.facilities.filter((f) => f.safety).every((f) => f.kind === 'fire-exit')).toBe(true);
    const ids = new Set(g.facilities.map((f) => f.id));
    for (const l of layout.landmarks) {
      expect(ids.has(l.id)).toBe(!['ATRIUM', 'BRIDGE'].includes(l.type));
    }
  });
});

describe('buildFloorGeometry details', () => {
  const layout: FloorLayout = {
    floor: 'FF',
    corridors: [{ id: 'CR-FF-01', name: 'c', widthM: 5, points: [[10, 20], [60, 20], [60, 40]] }],
    voids: [{ id: 'VD-FF-01', rect: { x: 60, y: 26, w: 20, h: 14 } }],
    gardens: [],
    fireCores: [],
    units: [{ id: 'ST-FF-001', rect: { x: 10, y: 0, w: 20, h: 18 }, entrance: { x: 20, y: 18 } }],
    landmarks: [],
    pillars: [],
  };

  it('puts the door gap on the edge nearest the entrance and centres it', () => {
    const g = buildFloorGeometry(layout, ctx);
    const south = g.walls.filter((w) => w.kind === 'partition' && Math.abs(w.y - (18 - WALL_THICKNESS_M)) < 1e-9);
    expect(south).toHaveLength(2);
    const [a, b] = [...south].sort((p, q) => p.x - q.x);
    expect(a && b).toBeTruthy();
    if (a === undefined || b === undefined) return;
    expect(b.x - (a.x + a.w)).toBeCloseTo(3, 9);
    expect((a.x + a.w + b.x) / 2).toBeCloseTo(20, 9);
  });

  it('builds a floor with no stores', () => {
    const g = buildFloorGeometry({ ...layout, units: [] }, ctx);
    expect(g.units).toEqual([]);
    expect(g.walls).toHaveLength(4);
    expect(g.corridors).toHaveLength(2);
  });

  it('handles a void next to a bridge corridor without changing the corridor', () => {
    const g = buildFloorGeometry(layout, ctx);
    expect(g.slabHoles).toHaveLength(1);
    expect(g.corridors[1]).toMatchObject({ x1: 60, y1: 20, x2: 60, y2: 40 });
  });

  it('shell walls sit on the extent edge', () => {
    const g = buildFloorGeometry(layout, ctx);
    const north = g.walls.find((w) => w.kind === 'shell' && w.y === 0 && w.h === SHELL_THICKNESS_M);
    expect(north?.w).toBe(ctx.extent.widthM);
  });
});

describe('the second layout renders with no code change', () => {
  it('builds geometry from layout-mini.json', () => {
    expect(fixture.floors).toHaveLength(1);
    const layout = fixture.layouts[fixture.floors[0]?.id ?? ''];
    if (layout === undefined) throw new Error('missing fixture layout');
    const g = buildFloorGeometry(layout, { extent: fixture.extent, heights: fixture.heights });
    expect(g.units).toHaveLength(2);
    expect(g.corridors).toHaveLength(1);
  });
});
