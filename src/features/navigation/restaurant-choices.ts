import { restaurantsByFloor } from '../../domain/discovery';
import { placeStopMinutes } from '../../domain/navigation';
import type { NavProgress } from '../../domain/navigation';
import type { Preference } from '../../domain/routing';
import type { TripData } from '../route-summary/trip-data';

/** One restaurant the shopper can add as the next stop (S12). */
export interface RestaurantChoice {
  id: string;
  name: string;
  floor: string;
  floorName: string;
  /** Extra walking minutes as the next stop; undefined when it cannot be reached or is already on the route. */
  minutes: number | undefined;
}

/** Restaurants lowest floor first, with the time each adds as the next stop. Only places on the walkable graph. */
export function restaurantChoices(data: TripData, progress: NavProgress, preference: Preference): RestaurantChoice[] {
  const picks = restaurantsByFloor(data.catalogue)
    .flatMap((group) => group.stores.map((store) => ({ store, floorName: group.floorName })))
    .filter(({ store }) => data.graph.places.has(store.id));
  const minutes = placeStopMinutes(data.graph, progress, preference, picks.map(({ store }) => store.id));
  return picks.map(({ store, floorName }) => ({ id: store.id, name: store.name, floor: store.floor, floorName, minutes: minutes[store.id] }));
}
