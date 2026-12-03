import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { navigateWithoutPause } from '../../app/navigation-state';
import type { Preference } from '../../app/session-schema';
import { sessionStore, useSession } from '../../app/session-store';
import { useBixCue } from '../bix/bix-cue-store';
import { emptyCue } from '../bix/screen-cues';
import { planFromChoices } from '../../domain/route-plan';
import { useIsPhone } from '../../ui/useIsPhone';
import { canRemoveStop, routedStopCount } from './remove-guard';
import { RouteSummaryView } from './RouteSummaryView';
import type { RouteOutcome, TripStop } from './RouteSummaryView';
import { loadTripData, stopsForTrip } from './trip-data';
import type { TripData } from './trip-data';

const RouteMiniMap = lazy(() => import('./RouteMiniMap'));
/** The loader stays up at least this long so a recalculation is visible even though the engine is fast. */
const RECALC_MS = 250;

function prefersReducedMotion(): boolean {
  return typeof globalThis.matchMedia === 'function' && globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Screen 8: plans from the session on every change, edits the session, and opens navigation. */
export function RouteSummaryScreen() {
  const navigate = useNavigate();
  const items = useSession((state) => state.shoppingList);
  const chosen = useSession((state) => state.chosenProducts);
  const start = useSession((state) => state.start);
  const preference = useSession((state) => state.preference);
  const manualOrder = useSession((state) => state.manualOrder);
  const removedStoreIds = useSession((state) => state.removedStoreIds);
  const phone = useIsPhone();
  const [data, setData] = useState<TripData | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [recalculating, setRecalculating] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [reduced] = useState(prefersReducedMotion);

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

  useEffect(
    () => () => {
      if (timer.current !== undefined) clearTimeout(timer.current);
    },
    [],
  );

  const trip = useMemo(() => {
    if (data === undefined) return undefined;
    const { stops, groups } = stopsForTrip(data, items, chosen);
    const remaining = stops.filter((stop) => !removedStoreIds.includes(stop.storeId));
    const result =
      start === null
        ? undefined
        : planFromChoices(data.graph, { stops, startNodeId: start.nodeId, preference, manualOrder, removedStoreIds });
    return { stops, remaining, groups, result };
  }, [data, items, chosen, start, preference, manualOrder, removedStoreIds]);
  // Only stops that are on the route count towards the "last store cannot be removed" rule; an unrouted stop cannot carry a trip.
  const routedCount = routedStopCount(trip?.result?.ok === true ? trip.result.orderedStoreIds : undefined, trip?.remaining.length ?? 0);

  // A stored start that is not on the map (data changed): send the shopper back to choose again.
  useEffect(() => {
    if (trip?.result?.ok === false && trip.result.error.code === 'unknown_start') {
      sessionStore.getState().clearStart();
      void navigate('/start');
    }
  }, [trip, navigate]);

  useBixCue(
    emptyCue(
      trip !== undefined && trip.stops.length === 0,
      recalculating ? 'route-planning' : trip?.result === undefined ? undefined : trip.result.ok ? 'route-ready' : 'no-route',
    ),
  );

  const itemName = (id: string) => items.find((item) => item.id === id)?.name;
  const itemNames = useMemo(
    () =>
      Object.fromEntries(
        (trip?.stops ?? []).map((stop) => [stop.storeId, stop.itemIds.map(itemName).filter((name): name is string => name !== undefined)]),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [trip, items],
  );

  const tripStops: TripStop[] = (trip?.remaining ?? []).map((stop) => ({
    storeId: stop.storeId,
    storeName: stop.storeName,
    floorName: data?.graph.floors.get(stop.floor)?.name ?? stop.floor,
    itemNames: itemNames[stop.storeId] ?? [],
  }));

  const outcome: RouteOutcome | undefined =
    trip?.result === undefined ? undefined : trip.result.ok ? { ok: true, view: trip.result.view, orderedStoreIds: trip.result.orderedStoreIds } : { ok: false, error: trip.result.error };

  function recalc(change: () => void) {
    change();
    setRecalculating(true);
    if (timer.current !== undefined) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setRecalculating(false);
    }, RECALC_MS);
  }

  function move(storeId: string, direction: -1 | 1) {
    if (trip?.result?.ok !== true) return;
    const order = [...trip.result.orderedStoreIds];
    const from = order.indexOf(storeId);
    const to = from + direction;
    if (from < 0 || to < 0 || to >= order.length) return;
    const moved = order.splice(from, 1);
    order.splice(to, 0, ...moved);
    recalc(() => {
      sessionStore.getState().setManualOrder(order);
    });
  }

  const map =
    phone || data === undefined || start === null || trip?.result?.ok !== true ? null : (
      <Suspense fallback={<p>Loading the map…</p>}>
        <RouteMiniMap data={data.mall.map} route={trip.result.route} startNodeId={start.nodeId} reducedMotion={reduced} />
      </Suspense>
    );

  return (
    <RouteSummaryView
      status={data !== undefined ? 'ready' : failed ? 'error' : 'loading'}
      outcome={outcome}
      startLabel={start?.label ?? ''}
      preference={preference}
      manual={manualOrder !== null}
      recalculating={recalculating}
      itemNames={itemNames}
      groups={trip?.groups ?? {}}
      tripStops={tripStops}
      remainingCount={routedCount}
      unroutedNames={trip?.result?.ok === true ? trip.result.unrouted.map((stop) => stop.storeName) : []}
      map={map}
      onPreference={(value: Preference) => {
        recalc(() => {
          sessionStore.getState().setPreference(value);
        });
      }}
      onMove={move}
      onBestOrder={() => {
        recalc(() => {
          sessionStore.getState().setManualOrder(null);
        });
      }}
      onRemove={(storeId) => {
        if (!canRemoveStop(routedCount)) return;
        recalc(() => {
          sessionStore.getState().removeStop(storeId);
        });
      }}
      onSwitchStore={(storeId) => {
        const itemId = trip?.stops.find((stop) => stop.storeId === storeId)?.itemIds[0];
        // S11: Discovery shows only this item and "Back to route" returns here with the start kept.
        void navigate('/discover', { state: { itemId, returnTo: 'route' } });
      }}
      onChangeStart={() => {
        navigateWithoutPause(() => void navigate('/start'));
      }}
      onStart={() => {
        if (trip?.result?.ok !== true) return;
        sessionStore.getState().confirmRoute();
        navigateWithoutPause(() => void navigate('/navigate'));
      }}
      onBack={() => {
        navigateWithoutPause(() => void navigate('/start'));
      }}
      onRetry={() => {
        setFailed(false);
        setAttempt((n) => n + 1);
      }}
    />
  );
}
