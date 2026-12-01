import type { ShoppingItem } from '../shopping/types';
import { candidates } from './candidates';
import { buildMatches, orderMatches } from './order';
import type { Catalogue, ProductMatch, SortKey } from './types';

export { buildCatalogue } from './catalogue';
export { formatRupees } from './explain';
export { stopsFromChoices, sharedStoreItemNames } from './stops';
export type { ChosenStops } from './stops';
export type {
  Catalogue,
  CatalogueProduct,
  CatalogueStore,
  ChosenStop,
  Grade,
  ProductMatch,
  SortKey,
} from './types';

/** Candidates, grades, explanations and order for one item: everything Screen 4 shows for it. */
export function matchesForItem(item: ShoppingItem, catalogue: Catalogue, sort: SortKey): ProductMatch[] {
  return orderMatches(item, buildMatches(item, candidates(item, catalogue), catalogue), sort);
}
