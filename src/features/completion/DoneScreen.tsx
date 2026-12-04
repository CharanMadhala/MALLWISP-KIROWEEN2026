import { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router';

import { navigateWithoutPause } from '../../app/navigation-state';
import { sessionStore, useSession } from '../../app/session-store';
import { guideToExit } from '../../domain/navigation';
import { minutesRoundedUp, roundDistanceM } from '../../domain/routing';
import { isVisitItem } from '../../domain/shopping/types';
import type { ShoppingItem } from '../../domain/shopping/types';
import { loadTripData, stopsForTrip } from '../route-summary/trip-data';
import type { TripData } from '../route-summary/trip-data';
import { DoneView } from './DoneView';
import type { ListRow } from './DoneView';

/** Screen 12 at /done: the summary of what was recorded, and the optional walk to an exit. */
export function DoneScreen() {
  const navigation = useSession((state) => state.navigation);
  const preference = useSession((state) => state.preference);
  const items = useSession((state) => state.shoppingList);
  const chosen = useSession((state) => state.chosenProducts);
  const removedStoreIds = useSession((state) => state.removedStoreIds);
  const navigate = useNavigate();
  const [data, setData] = useState<TripData | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [message, setMessage] = useState<string | undefined>(undefined);

  useEffect(() => {
    sessionStore.getState().completeStep('done');
  }, []);

  useEffect(() => {
    let current = true;
    loadTripData().then(
      (loaded) => {
        if (!current) return;
        setData(loaded);
        setFailed(false);
      },
      () => {
        if (current) setFailed(true);
      },
    );
    return () => {
      current = false;
    };
  }, [attempt]);

  const summary = useMemo(() => {
    if (data === undefined || navigation === null) return undefined;
    const products = new Map(data.catalogue.products.map((product) => [product.id, product]));
    const row = (itemId: string, name: string): ListRow => {
      // S12: a visit-only item names its store already; the row only adds the sticker and floor.
      const visitItem = items.find((item) => item.id === itemId);
      if (visitItem !== undefined && isVisitItem(visitItem)) {
        const store = data.catalogue.stores.get(visitItem.storeId);
        const sticker = store === undefined ? undefined : { storeId: store.id, name: store.name, group: data.mall.map.stores[store.id]?.group };
        return { itemId, label: name, floor: store?.floor ?? '', sticker };
      }
      // S12: an item can have several chosen stores. A bought item names the store where it was ticked.
      const stores = (chosen[itemId] ?? [])
        .map((id) => products.get(id))
        .map((product) => (product === undefined ? undefined : data.catalogue.stores.get(product.storeId)))
        .filter((store): store is NonNullable<typeof store> => store !== undefined);
      const boughtAt = navigation.purchasedAt[itemId];
      const store = stores.find((candidate) => candidate.id === boughtAt) ?? stores[0];
      const names = boughtAt !== undefined && store !== undefined ? [store.name] : [...new Set(stores.map((s) => s.name))];
      const sticker = store === undefined ? undefined : { storeId: store.id, name: store.name, group: data.mall.map.stores[store.id]?.group };
      return { itemId, label: names.length === 0 ? name : `${name} · ${names.join(' or ')}`, floor: store?.floor ?? '', sticker };
    };
    const ticked = (item: ShoppingItem) => navigation.purchasedItemIds.includes(item.id);
    const bought = items.filter((item) => ticked(item) && !isVisitItem(item)).map((item) => row(item.id, item.name));
    // S12: ticked visit-only stops are listed under "Visited", not "Bought".
    const visited = items.filter((item) => ticked(item) && isVisitItem(item)).map((item) => row(item.id, item.name));
    const remaining = items.filter((item) => !ticked(item)).map((item) => row(item.id, item.name));
    const { stops } = stopsForTrip(data, items, chosen);
    return {
      bought,
      visited,
      remaining,
      stats: {
        storesVisited: navigation.reachedStopIds.filter((id) => data.graph.places.get(id)?.kind === 'store').length,
        storesTotal: stops.filter((stop) => !removedStoreIds.includes(stop.storeId)).length,
        bought: bought.length,
        distanceM: roundDistanceM(navigation.walkedM),
        minutes: minutesRoundedUp(navigation.walkedMs),
      },
    };
  }, [data, navigation, items, chosen, removedStoreIds]);

  // Without saved progress there is nothing to summarise; the route summary is the nearest honest place.
  if (navigation === null) return <Navigate to="/route" replace />;

  const exit = navigation.exiting ? (navigation.order.length === 0 ? 'reached' : 'continue') : 'available';

  return (
    <DoneView
      status={failed && data === undefined ? 'error' : summary === undefined ? 'loading' : 'ready'}
      bought={summary?.bought ?? []}
      visited={summary?.visited ?? []}
      remaining={summary?.remaining ?? []}
      stats={summary?.stats ?? { storesVisited: 0, storesTotal: 0, bought: 0, distanceM: 0, minutes: 0 }}
      exit={exit}
      message={message}
      onExit={() => {
        if (exit === 'continue') {
          navigateWithoutPause(() => void navigate('/navigate'));
          return;
        }
        if (data === undefined) return;
        const result = guideToExit(data.graph, navigation, preference);
        if (!result.ok) {
          setMessage(result.message);
          return;
        }
        setMessage(undefined);
        sessionStore.getState().setNavigation(result.progress);
        sessionStore.getState().setPaused(false);
        navigateWithoutPause(() => void navigate('/navigate'));
      }}
      onNewList={() => {
        navigateWithoutPause(() => {
          sessionStore.getState().reset();
          void navigate('/');
        });
      }}
      onRetry={() => {
        setFailed(false);
        setAttempt((n) => n + 1);
      }}
    />
  );
}
