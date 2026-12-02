import type { ChosenStop } from '../discovery';
import { roundDistanceM } from '../routing';
import type { Graph, PlanError, Route } from '../routing';
import type { ConnectorView, FloorSectionView, RoutePlanError, RouteViewModel, StopView } from './types';

const CONNECTOR_NAME = { ESC: 'Escalator', LIFT: 'Lift', STAIR: 'Public stairs' } as const;

export function describeConnector(
  graph: Graph,
  type: keyof typeof CONNECTOR_NAME,
  fromFloorId: string,
  toFloorId: string,
): ConnectorView {
  const from = graph.floors.get(fromFloorId);
  const to = graph.floors.get(toFloorId);
  const direction = (to?.order ?? 0) > (from?.order ?? 0) ? 'up' : 'down';
  return { type, direction, fromFloorId, toFloorId, text: `${CONNECTOR_NAME[type]} ${direction} to ${to?.name ?? toFloorId}` };
}

/** Groups the route by floor: start card, stops and the floor changes between sections. */
export function toViewModel(route: Route, graph: Graph, stops: readonly ChosenStop[]): RouteViewModel {
  const byStore = new Map(stops.map((stop) => [stop.storeId, stop]));
  const floorName = (id: string): string => graph.floors.get(id)?.name ?? id;
  const startNode = graph.nodes[graph.nodeIndex.get(route.startNodeId) ?? -1];
  const startFloor = startNode?.floor ?? '';

  const sections: FloorSectionView[] = [];
  const open = (floorId: string, arrival?: ConnectorView): FloorSectionView => {
    const section: FloorSectionView = { floorId, floorName: floorName(floorId), entries: [], stopCount: 0, ...(arrival === undefined ? {} : { arrival }) };
    sections.push(section);
    return section;
  };
  let current = open(startFloor);
  current.entries.push({ kind: 'start', floor: startFloor });

  const connectors: ConnectorView[] = [];
  route.legs.forEach((leg, legIndex) => {
    for (const use of route.connectorsUsed.filter((u) => u.legIndex === legIndex)) {
      const view = describeConnector(graph, use.type, use.fromFloorId, use.toFloorId);
      connectors.push(view);
      current = open(use.toFloorId, view);
    }
    const stop = byStore.get(leg.stopId);
    const place = graph.places.get(leg.stopId);
    const stopView: StopView = {
      storeId: leg.stopId,
      storeName: stop?.storeName ?? place?.name ?? leg.stopId,
      floor: place?.floor ?? current.floorId,
      order: legIndex + 1,
      itemIds: stop?.itemIds ?? [],
      addedDistanceM: roundDistanceM(leg.distanceM),
    };
    current.entries.push({ kind: 'stop', stop: stopView });
    current.stopCount += 1;
  });

  return {
    sections,
    connectors,
    totals: {
      distanceM: route.displayedDistanceM,
      minutes: route.displayedMinutes,
      stops: route.legs.length,
      floors: new Set(sections.map((section) => section.floorId)).size,
    },
  };
}

export function planErrorMessage(error: PlanError): RoutePlanError {
  switch (error.code) {
    case 'unknown_start':
      return { code: 'unknown_start', message: 'Your start point is not on the map any more. Choose where you are again.' };
    case 'unknown_stop':
      return { code: 'unknown_stop', message: 'One of your stores is not on the map. Go back and choose another store.' };
    case 'too_many_stops':
      return { code: 'too_many_stops', message: `A trip can have up to ${String(error.max)} stores and you have ${String(error.count)}. Remove some stores to continue.` };
    case 'unreachable':
      return { code: 'unreachable', message: 'A valid walking route could not be found to every store. Try another start point or another store.' };
    case 'no_feasible_order':
      return { code: 'no_feasible_order', message: 'These stores cannot be visited in one trip with the chosen floor changes. Try another preference.' };
    case 'no_facility':
      return { code: 'no_feasible_order', message: 'No matching facility was found.' };
  }
}
