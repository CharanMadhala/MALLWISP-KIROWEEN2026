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
 * is not in the catalogue, are ignored. Two items chosen from one store form a single stop.
 * This is the hand-off to route planning (S6).
 */
export function stopsFromChoices(
  items: readonly ShoppingItem[],
  chosen: Readonly<Record<string, string>>,
  catalogue: Catalogue,
): ChosenStops {
  const products = new Map(catalogue.products.map((product) => [product.id, product]));
  const stops = new Map<string, { storeId: string; storeName: string; floor: string; itemIds: string[]; productIds: string[] }>();
  const unrouted: ShoppingItem[] = [];

  for (const item of items) {
    const productId = chosen[item.id];
    const product = productId === undefined ? undefined : products.get(productId);
    const store = product === undefined ? undefined : catalogue.stores.get(product.storeId);
    if (product === undefined || store === undefined) {
      unrouted.push(item);
      continue;
    }
    const stop = stops.get(store.id) ?? {
      storeId: store.id,
      storeName: store.name,
      floor: store.floor,
      itemIds: [],
      productIds: [],
    };
    stop.itemIds.push(item.id);
    stop.productIds.push(product.id);
    stops.set(store.id, stop);
  }
  return { stops: [...stops.values()], unrouted };
}

/** Names of the other items whose chosen product comes from the same store as `itemId`'s. */
export function sharedStoreItemNames(
  items: readonly ShoppingItem[],
  chosen: Readonly<Record<string, string>>,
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
