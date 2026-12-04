import { describe, expect, it } from 'vitest';
import { itemForStore, STORE_CATEGORY, VISIT_CATEGORY } from '../shopping/types';
import { buildCatalogue, matchesForItem, picksFor, restaurantsByFloor, stopsFromChoices, storesByFloor } from './index';
import type { CatalogueProduct } from './types';

const product = (id: string, storeId: string, floor: string): CatalogueProduct => ({
  id,
  name: id,
  brand: 'B',
  category: 'gifts.birthday',
  attributes: {},
  priceInr: 500,
  storeId,
  floor,
  illustration: '',
  keywords: [],
});

const catalogue = buildCatalogue(
  [product('PR-GIFT-0001', 'ST-LGF-005', 'LGF'), product('PR-GIFT-0002', 'ST-LGF-005', 'LGF'), product('PR-GIFT-0003', 'ST-FF-001', 'FF')],
  [
    { id: 'ST-TF-010', name: 'Game Zone Arcade', floor: 'TF' },
    { id: 'ST-FF-001', name: 'Nike Store', floor: 'FF' },
    { id: 'ST-SF-009', name: 'Spice Terrace Restaurant', floor: 'SF', restaurant: true },
    { id: 'ST-LGF-005', name: 'Giftwala', floor: 'LGF' },
  ],
  [
    { id: 'LGF', name: 'Lower Ground Floor', order: 0 },
    { id: 'FF', name: 'First Floor', order: 2 },
    { id: 'SF', name: 'Second Floor', order: 3 },
    { id: 'TF', name: 'Third Floor', order: 4 },
  ],
);

describe('S12: store and visit-only items', () => {
  it('turns a store with products into "Items from", and a restaurant or empty store into a visit', () => {
    expect(itemForStore('item-1', { id: 'ST-LGF-005', name: 'Giftwala' }, true)).toMatchObject({ name: 'Items from Giftwala', category: STORE_CATEGORY, storeId: 'ST-LGF-005' });
    expect(itemForStore('item-2', { id: 'ST-TF-010', name: 'Game Zone Arcade' }, false)).toMatchObject({ name: 'Visit: Game Zone Arcade', category: VISIT_CATEGORY });
    expect(itemForStore('item-3', { id: 'ST-SF-009', name: 'Spice Terrace Restaurant', restaurant: true }, true).category).toBe(VISIT_CATEGORY);
  });

  it('shows only the store\'s products for a store item, and none for a visit item', () => {
    const store = itemForStore('item-1', { id: 'ST-LGF-005', name: 'Giftwala' }, true);
    expect(matchesForItem(store, catalogue, 'best').map((m) => m.product.id)).toEqual(['PR-GIFT-0001', 'PR-GIFT-0002']);
    const visit = itemForStore('item-2', { id: 'ST-TF-010', name: 'Game Zone Arcade' }, false);
    expect(matchesForItem(visit, catalogue, 'best')).toEqual([]);
  });

  it('routes a visit item to its store with no product, and leaves an unknown store unrouted', () => {
    const visit = itemForStore('item-1', { id: 'ST-TF-010', name: 'Game Zone Arcade' }, false);
    const lost = itemForStore('item-2', { id: 'ST-XX-999', name: 'Gone' }, false);
    const { stops, unrouted } = stopsFromChoices([visit, lost], {}, catalogue);
    expect(stops).toEqual([{ storeId: 'ST-TF-010', storeName: 'Game Zone Arcade', floor: 'TF', itemIds: ['item-1'], productIds: [null] }]);
    expect(unrouted.map((i) => i.id)).toEqual(['item-2']);
  });

  it('lists stores lowest floor first and restaurants only on request', () => {
    expect(storesByFloor(catalogue).map((g) => g.floor)).toEqual(['LGF', 'FF', 'SF', 'TF']);
    expect(storesByFloor(catalogue)[0]?.stores[0]).toMatchObject({ name: 'Giftwala', productCount: 2, restaurant: false });
    expect(restaurantsByFloor(catalogue).flatMap((g) => g.stores.map((s) => s.id))).toEqual(['ST-SF-009']);
    expect(picksFor(catalogue, ['ST-SF-009', 'ST-XX-999']).map((s) => s.id)).toEqual(['ST-SF-009']);
  });
});
