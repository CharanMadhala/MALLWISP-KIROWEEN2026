import { useMemo } from 'react';
import type { Candidate } from '../../domain/location';
import { MapView } from '../navigation/map/MapView';
import type { MapData, MapMarker, Point } from '../navigation/map/types';

interface LocationMapProps {
  data: MapData;
  floor: string;
  chosen: Candidate | undefined;
  tappable: boolean;
  reducedMotion: boolean;
  onFloor: (floor: string) => void;
  onFloorPoint: (floor: string, point: Point) => void;
}

/** The confirm and tap map for Screen 7: one `start` marker, no route. Lazy-loaded by the screen. */
export default function LocationMap({ data, floor, chosen, tappable, reducedMotion, onFloor, onFloorPoint }: LocationMapProps) {
  const markers = useMemo<MapMarker[]>(
    () => (chosen === undefined ? [] : [{ id: 'start', kind: 'start', floor: chosen.floor, x: chosen.x, y: chosen.y, label: chosen.name }]),
    [chosen],
  );
  return (
    <MapView
      data={data}
      activeFloor={floor}
      onActiveFloorChange={onFloor}
      floorMode="active-only"
      markers={markers}
      selectedStoreIds={[]}
      reducedMotion={reducedMotion}
      onFloorPoint={tappable ? onFloorPoint : undefined}
    />
  );
}
