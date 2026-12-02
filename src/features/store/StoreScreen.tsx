import { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';

import { useTimedFlag } from '../../ui/motion/useTimedFlag';
import { useBixCue } from '../bix/bix-cue-store';
import { PURCHASED_CUE_MS, storeCue } from '../bix/screen-cues';
import { navigateWithoutPause } from '../../app/navigation-state';
import { sessionStore, useSession } from '../../app/session-store';
import { addFacilityStop, changeNext, continueAfterArrival, facilityOptions, setPurchased, setStoreDone, storePosition } from '../../domain/navigation';
import type { NavProgress } from '../../domain/navigation';
import { FacilitySheet, NextSheet } from '../navigation/ActionSheets';
import type { StopChoice } from '../navigation/model';
import { formatRupees } from '../list-review/format';
import { loadTripData, stopsForTrip } from '../route-summary/trip-data';
import type { TripData } from '../route-summary/trip-data';
import { StoreView } from './StoreView';
import type { StoreItemRow } from './StoreView';

type Sheet = 'none' | 'next' | 'facility';

/** Screen 11 at /store/:storeId: the checklist for a store the shopper has reached. */
export function StoreScreen() {
  const { storeId = '' } = useParams();
  const navigation = useSession((state) => state.navigation);
  const preference = useSession((state) => state.preference);
  const items = useSession((state) => state.shoppingList);
  const chosen = useSession((state) => state.chosenProducts);
  const navigate = useNavigate();
  const [data, setData] = useState<TripData | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [sheet, setSheet] = useState<Sheet>('none');
  const [facilityMessage, setFacilityMessage] = useState<string | undefined>(undefined);
  const [message, setMessage] = useState<string | undefined>(undefined);
  const [justBought, markBought] = useTimedFlag(PURCHASED_CUE_MS);
  useBixCue(storeCue(justBought));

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

  const reached = navigation !== null && navigation.reachedStopIds.includes(storeId) && !navigation.facilityStopIds.includes(storeId);

  const model = useMemo(() => {
    if (data === undefined || navigation === null || !reached) return undefined;
    const { stops } = stopsForTrip(data, items, chosen);
    const stop = stops.find((candidate) => candidate.storeId === storeId);
    const place = data.graph.places.get(storeId);
    const rows: StoreItemRow[] = [];
    stop?.itemIds.forEach((itemId, index) => {
      const item = items.find((candidate) => candidate.id === itemId);
      const product = data.catalogue.products.find((candidate) => candidate.id === stop.productIds[index]);
      if (item === undefined || product === undefined) return;
      rows.push({
        itemId,
        name: item.name,
        detail: `${product.name} · ${formatRupees(product.priceInr)} demo price`,
        bought: navigation.purchasedItemIds.includes(itemId),
      });
    });
    const position = storePosition(data.graph, navigation, storeId);
    const floor = data.graph.floors.get(place?.floor ?? '')?.name ?? '';
    return {
      name: place?.name ?? stop?.storeName ?? 'This store',
      where: `${floor} · stop ${String(position.index)} of ${String(position.total)}`,
      group: data.mall.map.stores[storeId]?.group,
      rows,
    };
  }, [data, navigation, reached, items, chosen, storeId]);

  const stopChoices = useMemo<StopChoice[]>(
    () =>
      (navigation?.order ?? []).map((id) => ({
        id,
        name: data?.graph.places.get(id)?.name ?? id,
        floorName: data?.graph.floors.get(data.graph.places.get(id)?.floor ?? '')?.name ?? '',
        facility: navigation?.facilityStopIds.includes(id) ?? false,
      })),
    [navigation, data],
  );

  // A store that has not been reached has no arrival screen: the shopper goes back to navigation.
  if (navigation === null || !reached) return <Navigate to="/navigate" replace />;

  const save = (next: NavProgress) => {
    sessionStore.getState().setNavigation(next);
  };
  const leaveForNavigation = (next: NavProgress) => {
    save(continueAfterArrival(next));
    void navigate('/navigate');
  };
  const last = navigation.order.length === 0;

  return (
    <>
      <StoreView
        status={failed && data === undefined ? 'error' : model === undefined ? 'loading' : 'ready'}
        storeName={model?.name ?? ''}
        where={model?.where ?? ''}
        storeId={storeId}
        group={model?.group}
        items={model?.rows ?? []}
        done={navigation.doneStoreIds.includes(storeId)}
        last={last}
        canChooseOther={navigation.order.length > 1}
        message={message}
        celebrating={justBought}
        onToggleItem={(itemId, bought) => {
          save(setPurchased(navigation, itemId, bought));
          if (bought) markBought();
        }}
        onDone={() => {
          save(setStoreDone(navigation, storeId, true));
        }}
        onNext={() => {
          if (last) {
            save(continueAfterArrival(navigation));
            sessionStore.getState().completeStep('navigate');
            navigateWithoutPause(() => void navigate('/done'));
          } else {
            leaveForNavigation(navigation);
          }
        }}
        onChooseOther={() => {
          setSheet('next');
        }}
        onAddStop={() => {
          setFacilityMessage(undefined);
          setSheet('facility');
        }}
        onPause={() => {
          save(continueAfterArrival(navigation));
          sessionStore.getState().setPaused(true);
          void navigate('/navigate');
        }}
        onRetry={() => {
          setFailed(false);
          setAttempt((n) => n + 1);
        }}
      />
      <NextSheet
        open={sheet === 'next'}
        stops={stopChoices}
        onClose={() => {
          setSheet('none');
        }}
        onPick={(id) => {
          setSheet('none');
          if (data === undefined) return;
          const result = changeNext(data.graph, navigation, preference, id);
          if (!result.ok) {
            setMessage(result.message);
            return;
          }
          setMessage(undefined);
          leaveForNavigation(result.progress);
        }}
      />
      <FacilitySheet
        open={sheet === 'facility'}
        options={data === undefined ? [] : facilityOptions(data.graph)}
        message={facilityMessage}
        onClose={() => {
          setSheet('none');
        }}
        onAdd={(type) => {
          if (data === undefined) return;
          const result = addFacilityStop(data.graph, navigation, preference, type);
          if (!result.ok) {
            setFacilityMessage(result.message);
            return;
          }
          setSheet('none');
          leaveForNavigation(result.progress);
        }}
      />
    </>
  );
}
