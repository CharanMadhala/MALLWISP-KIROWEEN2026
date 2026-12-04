import { isVisitItem } from '../shopping/types';
import type { ShoppingItem } from '../shopping/types';
import type { Catalogue, ChosenStop } from './types';

export interface ChosenStops {
  /** One stop per store, in order of first appearance in the list. */
  stops: ChosenStop[];
  /** Items with no valid chosen product. They are not routed. */
  unrouted: ShoppingItem[];
}

/**
 * Turns the shopper's choices into stops. Choices for an item that is not on the list, or for a product that
 * is not in the catalogue, are ignored. Two items chosen from one store form a single stop. An item with several chosen\n * products (S12) appears at each of their stores; it is unrouted only when none of its products is valid.
 * This is the hand-off to route planning (S6).
 */
export function stopsFromChoices(
  items: readonly ShoppingItem[],
  chosen: Readonly<Record<string, readonly string[]>>,
  catalogue: Catalogue,
): ChosenStops {
  const products = new Map(catalogue.products.map((product) => [product.id, product]));
  const stops = new Map<string, { storeId: string; storeName: string; floor: string; itemIds: string[]; productIds: (string | null)[] }>();
  const unrouted: ShoppingItem[] = [];
  const stopFor = (store: { id: string; name: string; floor: string }) =>
    stops.get(store.id) ?? { storeId: store.id, storeName: store.name, floor: store.floor, itemIds: [], productIds: [] };

  for (const item of items) {
    // S12: a visit-only item is a fixed stop at its store, with no product.
    if (isVisitItem(item)) {
      const store = catalogue.stores.get(item.storeId);
      if (store === undefined) {
        unrouted.push(item);
        continue;
      }
      const stop = stopFor(store);
      stop.itemIds.push(item.id);
      stop.productIds.push(null);
      stops.set(store.id, stop);
      continue;
    }
    let routed = false;
    for (const productId of chosen[item.id] ?? []) {
      const product = products.get(productId);
      const store = product === undefined ? undefined : catalogue.stores.get(product.storeId);
      if (product === undefined || store === undefined) continue;
      const stop = stopFor(store);
      // Two products of one item at the same store are one row: the first chosen product is shown.
      if (!stop.itemIds.includes(item.id)) {
        stop.itemIds.push(item.id);
        stop.productIds.push(product.id);
      }
      stops.set(store.id, stop);
      routed = true;
    }
    if (!routed) unrouted.push(item);
  }
  return { stops: [...stops.values()], unrouted };
}

/** Names of the other items whose chosen product comes from the same store as `itemId`'s. */
export function sharedStoreItemNames(
  items: readonly ShoppingItem[],
  chosen: Readonly<Record<string, readonly string[]>>,
  catalogue: Catalogue,
  itemId: string,
): string[] {
  const { stops } = stopsFromChoices(items, chosen, catalogue);
  const stop = stops.find((candidate) => candidate.itemIds.includes(itemId));
  if (stop === undefined) return [];
  return stop.itemIds
    .filter((id) => id !== itemId)
    .map((id) => items.find((item) => item.id === id)?.name)
    .filter((name): name is string => name !== undefined);
}
