// Demo route for the dev page and tests: scenario SC-ROUTE-01 (LGF pillar B12 to a First Floor and a Second Floor store),
// planned by the S2 engine on the generated graph.json. It crosses four floor changes (LGF, UGF, FF, SF).
import { buildGraph, planRoute } from '../../../../domain/routing';
import type { Preference, Route } from '../../../../domain/routing';
import { loadGraphData } from '../load-real-map-data';

const files = import.meta.glob<unknown>(
  ['/data/mall/hollow-moon/landmarks.json', '/data/mall/hollow-moon/scenarios.json'],
  { eager: true, import: 'default' },
);

interface LandmarksFile {
  landmarks: { id: string; nodeId: string }[];
}
interface ScenariosFile {
  scenarios: { id: string; startLandmarkId?: string; stopIds?: string[] }[];
}

export interface DemoRoute {
  route: Route;
  startNodeId: string;
  stopIds: string[];
}

export function planDemoRoute(preference: Preference = 'escalator'): DemoRoute {
  const landmarks = files['/data/mall/hollow-moon/landmarks.json'] as LandmarksFile | undefined;
  const scenarios = files['/data/mall/hollow-moon/scenarios.json'] as ScenariosFile | undefined;
  const scenario = scenarios?.scenarios.find((s) => s.id === 'SC-ROUTE-01');
  const startNodeId = landmarks?.landmarks.find((l) => l.id === scenario?.startLandmarkId)?.nodeId;
  if (scenario?.stopIds === undefined || startNodeId === undefined) throw new Error('Scenario SC-ROUTE-01 is incomplete.');
  const built = buildGraph(structuredClone(loadGraphData()));
  if (!built.ok) throw new Error('graph.json was rejected by the routing engine.');
  const planned = planRoute(built.graph, { startNodeId, stopIds: scenario.stopIds, preference, order: 'optimise' });
  if (!planned.ok) throw new Error(`Demo route failed: ${planned.error.code}`);
  return { route: planned.route, startNodeId, stopIds: scenario.stopIds };
}
