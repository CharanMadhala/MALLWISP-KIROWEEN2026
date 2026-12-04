import type { Catalogue, CatalogueStore } from './types';

/** One store in a picker list (S12). */
export interface StorePick {
  id: string;
  name: string;
  floor: string;
  restaurant: boolean;
  /** Catalogue products sold here. Zero means the store can only be visited. */
  productCount: number;
}

/** Stores of one floor, for a list grouped by floor. */
export interface FloorStores {
  floor: string;
  floorName: string;
  stores: StorePick[];
}

/**
 * Stores grouped by floor, lowest floor first (LGF to TF in the demo mall), names A to Z inside a floor.
 * `keep` filters the stores, for example to restaurants only. Floors with no store left are left out.
 */
export function storesByFloor(catalogue: Catalogue, keep: (store: StorePick) => boolean = () => true): FloorStores[] {
  const counts = new Map<string, number>();
  for (const product of catalogue.products) counts.set(product.storeId, (counts.get(product.storeId) ?? 0) + 1);
  const byFloor = new Map<string, StorePick[]>();
  for (const store of catalogue.stores.values()) {
    const pick = toPick(store, counts.get(store.id) ?? 0);
    if (!keep(pick)) continue;
    byFloor.set(store.floor, [...(byFloor.get(store.floor) ?? []), pick]);
  }
  const order = (floor: string) => catalogue.floors?.get(floor)?.order ?? Number.MAX_SAFE_INTEGER;
  return [...byFloor.entries()]
    .sort(([a], [b]) => order(a) - order(b) || a.localeCompare(b))
    .map(([floor, stores]) => ({
      floor,
      floorName: catalogue.floors?.get(floor)?.name ?? floor,
      stores: stores.sort((a, b) => a.name.localeCompare(b.name, 'en')),
    }));
}

function toPick(store: CatalogueStore, productCount: number): StorePick {
  return { id: store.id, name: store.name, floor: store.floor, restaurant: store.restaurant === true, productCount };
}

/** Restaurants only, grouped by floor. */
export function restaurantsByFloor(catalogue: Catalogue): FloorStores[] {
  return storesByFloor(catalogue, (store) => store.restaurant);
}

/** Picks in the order given, skipping ids the catalogue does not have (used by the example trip). */
export function picksFor(catalogue: Catalogue, ids: readonly string[]): StorePick[] {
  const all = storesByFloor(catalogue).flatMap((group) => group.stores);
  return ids.map((id) => all.find((store) => store.id === id)).filter((store): store is StorePick => store !== undefined);
}
