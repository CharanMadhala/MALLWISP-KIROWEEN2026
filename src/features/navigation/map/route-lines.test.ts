import { describe, expect, it } from 'vitest';

import { buildGraph, planRoute } from '../../../domain/routing';
import type { GraphData, Route } from '../../../domain/routing';
import { planDemoRoute } from './dev/demo-route';
import { loadRealMapData } from './load-real-map-data';
import { EMPTY_ROUTE_GEOMETRY, buildRouteGeometry, routeFloors, routePointCount } from './route-lines';
import type { MapNode } from './types';

const real = loadRealMapData();
const miniFiles = import.meta.glob<GraphData>('/data/fixtures/valid/routing-mini.graph.json', { eager: true, import: 'default' });
const miniFound = Object.values(miniFiles)[0];
if (miniFound === undefined) throw new Error('routing-mini fixture missing');
const miniData: GraphData = miniFound;
const miniNodes: Record<string, MapNode> = Object.fromEntries(miniData.nodes.map((n) => [n.id, { id: n.id, floor: n.floor, x: n.x, y: n.y }]));

function miniRoute(startNodeId: string, stopIds: string[]): Route {
  const built = buildGraph(structuredClone(miniData));
  if (!built.ok) throw new Error('mini graph invalid');
  const r = planRoute(built.graph, { startNodeId, stopIds, preference: 'escalator', order: 'manual' });
  if (!r.ok) throw new Error(r.error.code);
  return r.route;
}

describe('buildRouteGeometry', () => {
  it('is empty without a route', () => {
    expect(buildRouteGeometry(undefined, miniNodes)).toBe(EMPTY_ROUTE_GEOMETRY);
  });

  it('draws one floor, no floor change', () => {
    const g = buildRouteGeometry(miniRoute('UGF-N013', ['ST-UGF-002']), miniNodes);
    expect(g.floorChanges).toEqual([]);
    expect(g.polylines).toHaveLength(1);
    expect(g.polylines[0]?.isFinal).toBe(true);
    expect(g.missingNodeIds).toEqual([]);
  });

  it('a route with two floor changes has three floors of line and two changes', () => {
    const g = buildRouteGeometry(miniRoute('LGF-N013', ['ST-FF-001']), miniNodes);
    expect(g.floorChanges).toHaveLength(2);
    expect(routeFloors(g)).toEqual(['LGF', 'FF']);
    expect(g.polylines.filter((p) => p.isFinal)).toHaveLength(1);
    expect(g.floorChanges.map((c) => [c.fromFloor, c.toFloor])).toEqual([['LGF', 'UGF'], ['UGF', 'FF']]);
    expect(g.floorChanges[0]?.from).toEqual(g.floorChanges[0]?.to);
  });

  it('a start on a floor not in the route still draws the route floors only', () => {
    const g = buildRouteGeometry(miniRoute('UGF-N013', ['ST-FF-001']), miniNodes);
    expect(routeFloors(g)).not.toContain('LGF');
    expect(routePointCount(g, 'LGF')).toBe(0);
  });

  it('reports node IDs the map does not know instead of drawing them', () => {
    const route = miniRoute('UGF-N013', ['ST-UGF-002']);
    const g = buildRouteGeometry(route, {});
    expect(g.polylines).toEqual([]);
    expect(g.missingNodeIds.length).toBeGreaterThan(0);
  });

  it('never has consecutive duplicate points', () => {
    const g = buildRouteGeometry(miniRoute('LGF-N013', ['ST-FF-001', 'ST-LGF-001']), miniNodes);
    for (const line of g.polylines) {
      line.points.forEach((p, i) => {
        const prev = line.points[i - 1];
        if (prev !== undefined) expect(prev.x === p.x && prev.y === p.y).toBe(false);
      });
    }
  });
});

describe('demo route on the real graph', () => {
  const { route } = planDemoRoute();
  const g = buildRouteGeometry(route, real.nodes);

  it('has no missing nodes and at least two floor changes', () => {
    expect(g.missingNodeIds).toEqual([]);
    expect(g.floorChanges.length).toBeGreaterThanOrEqual(2);
  });

  it('draws a line on more than one floor, each with at least two points', () => {
    expect(routeFloors(g).length).toBeGreaterThanOrEqual(2);
    for (const p of g.polylines.filter((x) => !x.isFinal)) expect(p.points.length).toBeGreaterThanOrEqual(2);
  });

  it('every point lies inside the floor extent', () => {
    for (const p of g.polylines) {
      for (const pt of p.points) {
        expect(pt.x).toBeGreaterThanOrEqual(0);
        expect(pt.x).toBeLessThanOrEqual(real.extent.widthM);
        expect(pt.y).toBeGreaterThanOrEqual(0);
        expect(pt.y).toBeLessThanOrEqual(real.extent.depthM);
      }
    }
  });
});
