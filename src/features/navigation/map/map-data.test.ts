import { describe, expect, it } from 'vitest';

import { loadRealMapData } from './load-real-map-data';
import { buildFloorGeometry } from './geometry';
import { buildMapData } from './map-data';

const real = loadRealMapData();

describe('buildMapData with the real files', () => {
  it('has five floors in order with a layout each', () => {
    expect(real.floors.map((f) => f.id)).toEqual(['LGF', 'UGF', 'FF', 'SF', 'TF']);
    for (const f of real.floors) expect(real.layouts[f.id]?.floor).toBe(f.id);
  });

  it('every layout builds and every unit has a store name', () => {
    for (const f of real.floors) {
      const layout = real.layouts[f.id];
      if (layout === undefined) throw new Error('missing layout');
      const g = buildFloorGeometry(layout, { extent: real.extent, heights: real.heights });
      for (const u of g.units) expect(real.stores[u.id]?.name, u.id).toBeTruthy();
    }
  });

  it('exposes graph nodes with floor and metre coordinates', () => {
    const node = Object.values(real.nodes)[0];
    expect(node).toBeDefined();
    expect(typeof node?.x).toBe('number');
  });
});

describe('buildMapData errors', () => {
  const floors = { extent: { widthM: 1, depthM: 1 }, heights: { floorToFloorM: 5, partitionWallM: 3, shellWallM: 4 }, floors: [{ id: 'LGF', name: 'a', shortName: 'a', order: 0 }] };
  it('rejects a floor without a layout', () => {
    expect(() => buildMapData({ floors, layouts: [], stores: { stores: [] }, graph: { nodes: [] } })).toThrow(/No layout file/);
  });
  it('rejects a layout for an unknown floor', () => {
    const layout = { floor: 'XX', corridors: [], voids: [], gardens: [], fireCores: [], units: [], landmarks: [], pillars: [] };
    expect(() => buildMapData({ floors, layouts: [layout], stores: { stores: [] }, graph: { nodes: [] } })).toThrow(/unknown floor/);
  });
});
