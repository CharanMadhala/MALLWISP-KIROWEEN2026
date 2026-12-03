import { useMemo, useState } from 'react';
import type { Route } from '../../domain/routing';
import { MapView } from '../navigation/map/MapView';
import type { MapData, MapMarker } from '../navigation/map/types';

interface RouteMiniMapProps {
  data: MapData;
  route: Route;
  startNodeId: string;
  reducedMotion: boolean;
}

/** The mini map for Screen 8: the whole route across floors with the start and destination markers. Lazy-loaded. */
export default function RouteMiniMap({ data, route, startNodeId, reducedMotion }: RouteMiniMapProps) {
  const startFloor = data.nodes[startNodeId]?.floor ?? data.floors[0]?.id ?? '';
  const [floor, setFloor] = useState(startFloor);
  const markers = useMemo<MapMarker[]>(() => {
    const start = data.nodes[startNodeId];
    return start === undefined ? [] : [{ id: 'start', kind: 'start', floor: start.floor, x: start.x, y: start.y, label: 'Start' }];
  }, [data, startNodeId]);
  return (
    <MapView
      data={data}
      activeFloor={floor}
      onActiveFloorChange={setFloor}
      floorMode="active-only"
      route={route}
      markers={markers}
      selectedStoreIds={route.stopIds}
      reducedMotion={reducedMotion}
    />
  );
}
