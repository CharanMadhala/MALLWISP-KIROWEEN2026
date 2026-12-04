import { useEffect, useMemo, useState } from 'react';
import { Checkbox } from '../../ui/Checkbox/Checkbox';
import { ConfirmDialog } from '../../ui/ConfirmDialog/ConfirmDialog';
import { Navigate, useNavigate, useParams } from 'react-router';

import { useTimedFlag } from '../../ui/motion/useTimedFlag';
import { useBixCue } from '../bix/bix-cue-store';
import { PURCHASED_CUE_MS, storeCue } from '../bix/screen-cues';
import { navigateWithoutPause } from '../../app/navigation-state';
import { sessionStore, useSession } from '../../app/session-store';
import { addFacilityStop, addPlaceStop, changeNext, continueAfterArrival, facilityOptions, setPurchased, setStoreDone, storePosition } from '../../domain/navigation';
import type { FacilityStopResult, NavProgress } from '../../domain/navigation';
import { restaurantChoices } from '../navigation/restaurant-choices';
import { FacilitySheet, NextSheet } from '../navigation/ActionSheets';
import type { StopChoice } from '../navigation/model';
import { formatRupees } from '../list-review/format';
import { isVisitItem } from '../../domain/shopping/types';
import { loadTripData, stopsForTrip } from '../route-summary/trip-data';
import type { TripData } from '../route-summary/trip-data';
import { StoreView } from './StoreView';
import type { StoreItemRow } from './StoreView';
import styles from './StoreScreen.module.css';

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
  /** S12: names of this store's items that are not ticked, while the leave confirmation is open. */
  const [unticked, setUnticked] = useState<StoreItemRow[] | undefined>(undefined);
  /** Items ticked inside the leave pop-up (S12). */
  const [ticks, setTicks] = useState<string[]>([]);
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
      if (item === undefined) return;
      // S12: a visit-only item has no product; its tick means "Visited".
      if (isVisitItem(item)) {
        rows.push({ itemId, name: item.name, detail: 'Tick when you have visited', bought: navigation.purchasedItemIds.includes(itemId), visit: true });
        return;
      }
      const product = data.catalogue.products.find((candidate) => candidate.id === stop.productIds[index]);
      if (product === undefined) return;
      const boughtAt = navigation.purchasedItemIds.includes(itemId) ? (navigation.purchasedAt[itemId] ?? storeId) : undefined;
      rows.push({
        itemId,
        name: item.name,
        detail: `${product.name} · ${formatRupees(product.priceInr)} demo price`,
        bought: navigation.purchasedItemIds.includes(itemId),
        ...(boughtAt !== undefined && boughtAt !== storeId ? { boughtElsewhere: data.graph.places.get(boughtAt)?.name ?? 'another store' } : {}),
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
  const applyStop = (result: FacilityStopResult) => {
    if (!result.ok) {
      setFacilityMessage(result.message);
      return;
    }
    setSheet('none');
    leaveForNavigation(result.progress);
  };
  const goNext = (progress: NavProgress = navigation) => {
    if (last) {
      save(continueAfterArrival(progress));
      sessionStore.getState().completeStep('navigate');
      navigateWithoutPause(() => void navigate('/done'));
    } else {
      leaveForNavigation(progress);
    }
  };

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
          save(setPurchased(navigation, itemId, bought, storeId));
          if (bought) markBought();
        }}
        onDone={() => {
          save(setStoreDone(navigation, storeId, true));
        }}
        onNext={() => {
          // S12: confirm before leaving when an item for this store is not ticked (and not bought elsewhere).
          const open = (model?.rows ?? []).filter((row) => !row.bought);
          if (open.length > 0) {
            setTicks([]);
            setUnticked(open);
            return;
          }
          goNext();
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
      <ConfirmDialog
        open={unticked !== undefined}
        title={unticked?.length === 1 ? 'One item is not ticked' : 'Some items are not ticked'}
        message={`Tick what you bought here. Anything left unticked stays on your list as not bought.`}
        confirmLabel={last ? 'Finish' : 'Continue'}
        cancelLabel="Cancel"
        onConfirm={() => {
          // S12: save the ticks made in the pop-up, then leave with that progress.
          let next = navigation;
          for (const id of ticks) next = setPurchased(next, id, true, storeId);
          setUnticked(undefined);
          if (ticks.length > 0) markBought();
          goNext(next);
        }}
        onCancel={() => {
          setUnticked(undefined);
        }}
      >
        <ul className={styles.items} aria-label="Items not ticked yet">
          {(unticked ?? []).map((row) => (
            <li key={row.itemId}>
              <Checkbox
                label={row.name}
                checked={ticks.includes(row.itemId)}
                aria-describedby={`leave-detail-${row.itemId}`}
                onChange={(event) => {
                  const on = event.target.checked;
                  setTicks((current) => (on ? [...current, row.itemId] : current.filter((id) => id !== row.itemId)));
                }}
              />
              <span id={`leave-detail-${row.itemId}`} className={styles.detail}>
                {row.detail}
              </span>
            </li>
          ))}
        </ul>
      </ConfirmDialog>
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
        restaurants={sheet === 'facility' && data !== undefined ? restaurantChoices(data, navigation, preference) : []}
        message={facilityMessage}
        onClose={() => {
          setSheet('none');
        }}
        onAdd={(type) => {
          if (data === undefined) return;
          applyStop(addFacilityStop(data.graph, navigation, preference, type));
        }}
        onAddPlace={(placeId) => {
          if (data === undefined) return;
          applyStop(addPlaceStop(data.graph, navigation, preference, placeId));
        }}
      />
    </>
  );
}
