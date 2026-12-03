import type { Route } from '../../domain/routing';
import { MapView } from './map/MapView';
import type { MapData, MapFocus, MapMarker, Point, RendererStatus } from './map/types';

interface NavMapProps {
  data: MapData;
  route: Route | undefined;
  markers: MapMarker[];
  selectedStoreIds: string[];
  floor: string;
  onFloor: (floor: string) => void;
  /** Eases the camera to a point (S11: an added stop). */
  focus?: MapFocus | undefined;
  hiddenFacilityKinds: readonly string[];
  /** Set while the shopper taps the map to say where they are. */
  onFloorPoint: ((floor: string, point: Point) => void) | undefined;
  reducedMotion: boolean;
  onStatusChange: (status: RendererStatus) => void;
}

/** The navigation map: the shared map view with the live route, Bix at the confirmed node and facility filters. Lazy-loaded. */
export default function NavMap(props: NavMapProps) {
  return (
    <MapView
      data={props.data}
      activeFloor={props.floor}
      onActiveFloorChange={props.onFloor}
      floorMode="active-only"
      focus={props.focus}
      {...(props.route === undefined ? {} : { route: props.route })}
      markers={props.markers}
      selectedStoreIds={props.selectedStoreIds}
      hiddenFacilityKinds={props.hiddenFacilityKinds}
      reducedMotion={props.reducedMotion}
      onFloorPoint={props.onFloorPoint}
      onStatusChange={props.onStatusChange}
    />
  );
}
