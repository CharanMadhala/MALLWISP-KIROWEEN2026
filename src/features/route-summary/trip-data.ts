import { stopsFromChoices } from '../../domain/discovery';
import type { Catalogue, ChosenStop } from '../../domain/discovery';
import type { ShoppingItem } from '../../domain/shopping/types';
import { buildGraph } from '../../domain/routing';
import type { Graph } from '../../domain/routing';
import { loadCatalogue } from '../discover/catalogue';
import { loadLazyMall } from '../navigation/map/load-lazy-map-data';
import type { LazyMall } from '../navigation/map/load-lazy-map-data';

/** Everything Screens 5 and 8 need from data files: the walkable graph, the map and the catalogue. */
export interface TripData {
  mall: LazyMall;
  graph: Graph;
  catalogue: Catalogue;
}

export async function loadTripData(): Promise<TripData> {
  const [mall, catalogue] = await Promise.all([loadLazyMall(), loadCatalogue()]);
  const built = buildGraph(mall.graph);
  if (!built.ok) throw new Error(`The mall graph is invalid: ${built.errors[0]?.message ?? 'unknown error'}`);
  return { mall, graph: built.graph, catalogue };
}

/** The stops for the shopper's choices, one per store, and the category group of each store (it picks the sticker art). */
export function stopsForTrip(
  data: TripData,
  items: readonly ShoppingItem[],
  chosen: Readonly<Record<string, readonly string[]>>,
): { stops: ChosenStop[]; groups: Record<string, string | undefined> } {
  const { stops } = stopsFromChoices(items, chosen, data.catalogue);
  const groups = Object.fromEntries(stops.map((stop) => [stop.storeId, data.mall.map.stores[stop.storeId]?.group]));
  return { stops, groups };
}

export function floorName(data: TripData, floorId: string): string {
  return data.graph.floors.get(floorId)?.name ?? floorId;
}
