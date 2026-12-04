import { Suspense, lazy, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { useNavigate } from 'react-router';

import { navigateWithoutPause } from '../../app/navigation-state';
import { sessionStore, useSession } from '../../app/session-store';
import { snapToNode } from '../../domain/location';
import type { Candidate } from '../../domain/location';
import {
  addFacilityStop,
  addPlaceStop,
  changeNext,
  confirmCheckpoint,
  continueAfterArrival,
  deriveView,
  describeNode,
  facilityOptions,
  relocate,
  skipStop,
  startNavigation,
} from '../../domain/navigation';
import type { NavProgress, NavResult, NavView } from '../../domain/navigation';
import { planFromChoices } from '../../domain/route-plan';
import { LazyScene } from '../../ui/motion/LazyScene';
import { useTimedFlag } from '../../ui/motion/useTimedFlag';
import { ConfirmDialog } from '../../ui/ConfirmDialog/ConfirmDialog';
import { useBixCue } from '../bix/bix-cue-store';
import { RESUMED_CUE_MS, navigationCue } from '../bix/screen-cues';
import { getAssistantSessionId } from '../assistant/http-service';
import { listOptionsPage } from '../location/list-options';
import { buildLocationData } from '../location/location-data';
import type { LocationData } from '../location/location-data';
import { resolveText } from '../location/location-flow';
import { createHttpLocationService } from '../location/location-service';
import type { LocationService } from '../location/location-service';
import { initialState, reduce } from '../location/location-state';
import type { MapFocus, MapMarker, Point, RendererStatus } from './map/types';
import { loadTripData, stopsForTrip } from '../route-summary/trip-data';
import type { TripData } from '../route-summary/trip-data';
import { LIFT_HOLD_MS, transitionModel } from './floor-transition/transition';
import type { FloorTransitionModel } from './floor-transition/transition';
import { FacilitySheet, MoreSheet, NextSheet, RelocateSheet } from './ActionSheets';
import { DEFAULT_SHOWN, FACILITY_FILTERS } from './model';
import type { PanelModel, StopChoice } from './model';
import { NavigationView } from './NavigationView';
import { restaurantChoices } from './restaurant-choices';
import { artForFacilityType } from '../../ui/FacilitySticker/facility-art';
import type { FacilityStopResult } from '../../domain/navigation';

const NavMap = lazy(() => import('./NavMap'));
const FloorTransition = lazy(() => import('./floor-transition/FloorTransition'));
/** The "recalculating" state stays up at least this long so it is visible even though the engine is fast. */
const RECALC_MS = 250;
const MAX_TAP_LABEL_M = 15;

type Sheet = 'none' | 'more' | 'next' | 'facility' | 'relocate';
type Confirm = 'none' | 'skip' | 'floor' | 'resume';

function prefersReducedMotion(): boolean {
  return typeof globalThis.matchMedia === 'function' && globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function createService(): LocationService {
  return createHttpLocationService({ fetchFn: (input, init) => globalThis.fetch(input, init), sessionId: getAssistantSessionId() });
}

function plural(n: number, one: string, many: string): string {
  return n === 1 ? one : many;
}

/** Screens 9 and 10: derives the view from stored progress, applies the in-journey controls and renders the map and panel. */
export function NavigationScreen({ service }: { service?: LocationService }) {
  const navigate = useNavigate();
  const navigation = useSession((state) => state.navigation);
  const paused = useSession((state) => state.paused);
  const start = useSession((state) => state.start);
  const preference = useSession((state) => state.preference);
  const items = useSession((state) => state.shoppingList);
  const chosen = useSession((state) => state.chosenProducts);
  const manualOrder = useSession((state) => state.manualOrder);
  const removedStoreIds = useSession((state) => state.removedStoreIds);

  const [data, setData] = useState<TripData | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [floorChoice, setFloorChoice] = useState<string | undefined>(undefined);
  // S11: after a facility stop is added the map shows its floor and eases to it.
  const [focus, setFocus] = useState<MapFocus | undefined>(undefined);
  const [panelTab, setPanelTab] = useState<'next' | 'steps'>('next');
  const [shown, setShown] = useState<readonly string[]>(DEFAULT_SHOWN);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sheet, setSheet] = useState<Sheet>('none');
  const [confirm, setConfirm] = useState<Confirm>('none');
  const [rerouting, setRerouting] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'warning'; text: string } | undefined>(undefined);
  const [facilityMessage, setFacilityMessage] = useState<string | undefined>(undefined);
  const [mapStatus, setMapStatus] = useState<RendererStatus>('loading');
  const [tapping, setTapping] = useState(false);
  const [resumeAfter, setResumeAfter] = useState(false);
  const [relocateMessage, setRelocateMessage] = useState<string | undefined>(undefined);
  const [search, setSearch] = useState('');
  const [svc] = useState<LocationService>(() => service ?? createService());
  const [reduced] = useState(prefersReducedMotion);
  const [lift, setLift] = useState<FloorTransitionModel | undefined>(undefined);
  const [liftOn, showLift] = useTimedFlag(LIFT_HOLD_MS);
  const [resumedOn, markResumed] = useTimedFlag(RESUMED_CUE_MS);
  const [loc, dispatch] = useReducer(reduce, undefined, () => initialState('LGF'));
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const counter = useRef(0);
  const leaving = useRef(false);

  // Reaching a store opens its checklist (Screen 11). Facility stops and the exit stay in the panel.
  const arrivedId = navigation?.arrivedStopId ?? null;
  const arrivedIsStore = arrivedId !== null && navigation !== null && !navigation.facilityStopIds.includes(arrivedId) && !navigation.exiting;
  useEffect(() => {
    if (arrivedIsStore && arrivedId !== null) void navigate(`/store/${arrivedId}`, { replace: true });
  }, [arrivedIsStore, arrivedId, navigate]);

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

  // First visit after "Start navigation": plan the shopper's chosen stops and store the compact progress.
  const initial = useMemo<NavResult<{ progress: NavProgress }> | undefined>(() => {
    if (data === undefined || navigation !== null || start === null) return undefined;
    const { stops } = stopsForTrip(data, items, chosen);
    const plan = planFromChoices(data.graph, { stops, startNodeId: start.nodeId, preference, manualOrder, removedStoreIds });
    if (!plan.ok) return { ok: false, message: plan.error.message };
    return startNavigation(data.graph, start.nodeId, plan.orderedStoreIds, preference);
  }, [data, navigation, start, items, chosen, preference, manualOrder, removedStoreIds]);
  useEffect(() => {
    if (initial?.ok === true && !leaving.current) sessionStore.getState().setNavigation(initial.progress);
  }, [initial]);
  const startError = initial?.ok === false ? initial.message : undefined;

  const derived = useMemo(
    () => (data === undefined || navigation === null ? undefined : deriveView(data.graph, navigation, preference)),
    [data, navigation, preference],
  );
  const view: NavView | undefined = derived?.ok === true ? derived.view : undefined;
  const positionFloor = view?.positionFloorId;
  // The map follows the confirmed position to its floor; the shopper can still look at other floors.
  const [seenFloor, setSeenFloor] = useState<string | undefined>(undefined);
  if (positionFloor !== seenFloor) {
    setSeenFloor(positionFloor);
    if (positionFloor !== undefined) setFloorChoice(positionFloor);
  }

  const locationData = useMemo<LocationData | undefined>(() => {
    if (data === undefined) return undefined;
    try {
      return buildLocationData(data.mall);
    } catch {
      return undefined;
    }
  }, [data]);

  const status: 'loading' | 'error' | 'ready' | 'invalid' =
    failed && data === undefined
      ? 'error'
      : data === undefined
        ? 'loading'
        : startError !== undefined || (derived !== undefined && !derived.ok)
          ? 'invalid'
          : view === undefined
            ? 'loading'
            : 'ready';
  const message = startError ?? (derived?.ok === false ? derived.message : undefined);

  const graph = data?.graph;
  const placeName = (id: string): string => graph?.places.get(id)?.name ?? id;
  const floorName = (id: string): string => graph?.floors.get(id)?.name ?? id;
  const floorShort = (id: string): string => data?.mall.map.floors.find((f) => f.id === id)?.shortName ?? id;

  function apply(result: NavResult<{ progress: NavProgress }>, okText?: (progress: NavProgress) => string): boolean {
    if (!result.ok) {
      setNotice({ tone: 'warning', text: result.message });
      return false;
    }
    sessionStore.getState().setNavigation(result.progress);
    setNotice(okText === undefined ? undefined : { tone: 'info', text: okText(result.progress) });
    return true;
  }

  function recalc(change: () => boolean) {
    setRerouting(true);
    if (timer.current !== undefined) clearTimeout(timer.current);
    const ok = change();
    timer.current = setTimeout(() => {
      setRerouting(false);
    }, ok ? RECALC_MS : 0);
  }

  const panel: PanelModel | undefined = useMemo(() => {
    if (view === undefined || navigation === null || graph === undefined) return undefined;
    const current = view.current;
    const confirmed = navigation.confirmedCheckpoints;
    const next = current === undefined ? undefined : view.steps[current.index + 1];
    const nextConnector = current === undefined ? undefined : view.steps.find((s) => s.index > current.index && s.legIndex === current.legIndex && s.kind === 'connector');
    const sameFloor = current !== undefined && current.fromFloorId === current.floorId;
    const nextStop = view.nextStopId;
    const arrivedId = navigation.arrivedStopId;
    const arrivedPlace = arrivedId === null ? undefined : graph.places.get(arrivedId);
    const fromOrder = current === undefined ? 0 : Math.abs((graph.floors.get(current.floorId)?.order ?? 0) - (graph.floors.get(current.fromFloorId)?.order ?? 0));
    return {
      floorLabel: current === undefined ? floorName(view.positionFloorId) : sameFloor ? floorName(current.floorId) : `${floorName(current.fromFloorId)} → ${floorName(current.floorId)}`,
      nextStopLabel: nextStop === undefined ? undefined : `Next: ${placeName(nextStop)} · ${floorShort(graph.places.get(nextStop)?.floor ?? '')}`,
      instruction: current?.text ?? '',
      distanceLabel:
        current === undefined
          ? undefined
          : current.distanceM !== undefined
            ? `${String(current.distanceM)} m to checkpoint`
            : current.kind === 'connector'
              ? `${String(fromOrder)} ${plural(fromOrder, 'floor', 'floors')}`
              : current.isArrival
                ? 'At the destination'
                : undefined,
      thenLabel: nextConnector !== undefined && nextConnector.index !== current?.index ? `Next: ${nextConnector.text}` : next !== undefined && next.legIndex === current?.legIndex ? `Then: ${next.text}` : undefined,
      pose: current?.kind === 'connector' ? 'flying' : 'pointing',
      stepIndex: confirmed,
      floorChange: current?.confirmFloorChange === true ? { toFloorName: floorName(current.floorId) } : undefined,
      steps: view.steps.map((step) => ({
        index: step.index,
        text: step.text,
        floorShort: floorShort(step.floorId),
        state: step.index < confirmed ? 'done' : step.index === confirmed ? 'current' : 'upcoming',
      })),
      stopsLeft: navigation.order.length,
      totalsLabel: `${String(view.remaining.distanceM)} m · ${String(view.remaining.minutes)} min`,
      arrived:
        arrivedPlace === undefined
          ? undefined
          : {
              stopName: arrivedPlace.name,
              floorName: floorName(arrivedPlace.floor),
              storeId: arrivedPlace.id,
              group: data?.mall.map.stores[arrivedPlace.id]?.group,
              facility: navigation.facilityStopIds.includes(arrivedPlace.id),
              // S12: a facility stop shows its own sticker: restaurant, washroom, seating or refreshments.
              art:
                !navigation.facilityStopIds.includes(arrivedPlace.id) || navigation.exiting
                  ? undefined
                  : data?.catalogue.stores.get(arrivedPlace.id)?.restaurant === true
                    ? 'restaurant'
                    : artForFacilityType(arrivedPlace.facilityType),
              exit: navigation.exiting,
              last: navigation.order.length === 0,
            },
      finished: view.finished && arrivedPlace === undefined,
    };
    // The helpers read `graph` and `data`, which are covered by the dependencies.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, navigation, graph, data]);

  const markers = useMemo<MapMarker[]>(() => {
    if (view === undefined || navigation === null || graph === undefined || data === undefined) return [];
    const node = data.mall.map.nodes[view.positionNodeId];
    const list: MapMarker[] = [];
    for (const id of navigation.order) {
      const place = graph.places.get(id);
      if (place !== undefined) list.push({ id: `stop-${id}`, kind: 'destination', floor: place.floor, x: place.x, y: place.y, label: place.name.slice(0, 18) });
    }
    if (node !== undefined) list.push({ id: 'bix', kind: 'bix', floor: node.floor, x: node.x, y: node.y, label: describeNode(graph, view.positionNodeId) });
    return list;
  }, [view, navigation, graph, data]);

  const stopChoices = useMemo<StopChoice[]>(
    () =>
      (navigation?.order ?? []).map((id) => ({
        id,
        name: placeName(id),
        floorName: floorName(graph?.places.get(id)?.floor ?? ''),
        facility: navigation?.facilityStopIds.includes(id) ?? false,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [navigation, graph],
  );

  const pref = preference;
  const page = useMemo(
    () => (locationData === undefined ? { options: [], total: 0 } : listOptionsPage(locationData.index, loc.floor, search)),
    [locationData, loc.floor, search],
  );

  /** A facility or restaurant stop was added (or refused): save it, show its floor and say how long it adds. */
  function applyStop(result: FacilityStopResult) {
    if (!result.ok) {
      setFacilityMessage(result.message);
      return;
    }
    const map = graph;
    closeSheets();
    recalc(() => {
      sessionStore.getState().setNavigation(result.progress);
      const place = map?.places.get(result.facilityId);
      if (place !== undefined) {
        setFloorChoice(place.floor);
        setFocus((previous) => ({ token: (previous?.token ?? 0) + 1, x: place.x, y: place.y }));
      }
      setNotice({ tone: 'info', text: `Added ${placeName(result.facilityId)} as your next stop. It adds about ${String(result.addedMinutes)} ${plural(result.addedMinutes, 'minute', 'minutes')} of walking.` });
      return true;
    });
  }

  function closeSheets() {
    setSheet('none');
    setFacilityMessage(undefined);
  }

  function reached() {
    if (navigation === null || graph === undefined) return;
    const changing = view?.current;
    const result = confirmCheckpoint(graph, navigation, pref, navigation.confirmedCheckpoints);
    // The lift scene starts after the confirmation has been applied, so it never delays the action.
    if (apply(result) && panel?.floorChange !== undefined && changing !== undefined) {
      setLift(
        transitionModel({
          fromName: floorName(changing.fromFloorId),
          toName: floorName(changing.floorId),
          fromOrder: graph.floors.get(changing.fromFloorId)?.order ?? 0,
          toOrder: graph.floors.get(changing.floorId)?.order ?? 0,
        }),
      );
      showLift();
    }
    setPanelTab('next');
  }

  function onReachedClick() {
    if (panel?.floorChange !== undefined) setConfirm('floor');
    else reached();
  }

  function doSkip() {
    setConfirm('none');
    if (navigation === null || graph === undefined) return;
    const target = navigation.order[0];
    recalc(() => apply(skipStop(graph, navigation, pref), () => `Skipped ${target === undefined ? 'the stop' : placeName(target)}. The rest of your route was recalculated.`));
  }

  function openRelocate(after: boolean) {
    setResumeAfter(after);
    setRelocateMessage(undefined);
    dispatch({ type: 'reject' });
    dispatch({ type: 'floor', floor: view?.positionFloorId ?? 'LGF' });
    dispatch({ type: 'edit', text: '' });
    setSearch('');
    setSheet('relocate');
  }

  function find() {
    if (locationData === undefined) return;
    counter.current += 1;
    const key = `n${String(counter.current)}`;
    void resolveText(loc.text, locationData.index, svc, key, () => {
      dispatch({ type: 'resolving' });
    }).then((action) => {
      dispatch(action);
    });
  }

  function confirmRelocate() {
    const target = loc.chosen;
    if (target === undefined || navigation === null || graph === undefined) return;
    closeSheets();
    recalc(() => {
      const ok = apply(relocate(graph, navigation, pref, target.nodeId, manualOrder === null), () => `Route recalculated from ${target.name}.`);
      if (ok && resumeAfter) {
        sessionStore.getState().setPaused(false);
        markResumed();
      }
      return ok;
    });
    setResumeAfter(false);
  }

  const onFloorPoint = useCallback(
    (floor: string, point: Point) => {
      if (locationData === undefined) return;
      const snapped = snapToNode(point, floor, locationData.snapNodes);
      const node = snapped === undefined ? undefined : locationData.mall.map.nodes[snapped.nodeId];
      if (snapped === undefined || node === undefined) {
        setRelocateMessage('There is no walkable spot close to where you tapped. Tap nearer a corridor, or choose from the list.');
        setTapping(false);
        setSheet('relocate');
        return;
      }
      let best: { name: string; d: number } | undefined;
      for (const entry of locationData.index.entries) {
        const c = entry.candidate;
        if (c.floor !== floor) continue;
        const d = Math.hypot(c.x - node.x, c.y - node.y);
        if (best === undefined || d < best.d) best = { name: c.name, d };
      }
      const near = best !== undefined && best.d <= MAX_TAP_LABEL_M ? best.name : undefined;
      const short = floorShort(floor);
      const candidate: Candidate = {
        kind: 'landmark',
        id: `TAP-${snapped.nodeId}`,
        name: near === undefined ? `A spot on ${short}` : `A spot near ${near}`,
        floor,
        description: `The walkable point closest to where you tapped on ${short}.`,
        nodeId: snapped.nodeId,
        x: node.x,
        y: node.y,
      };
      dispatch({ type: 'pick', candidate });
      setTapping(false);
      setSheet('relocate');
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locationData, data],
  );

  const hiddenKinds = FACILITY_FILTERS.filter((f) => !shown.includes(f.id)).flatMap((f) => f.kinds);
  const map =
    data === undefined || view === undefined || navigation === null ? null : (
      <Suspense fallback={<p>Loading the map…</p>}>
        <NavMap
          data={data.mall.map}
          route={view.route}
          markers={markers}
          selectedStoreIds={navigation.order.filter((id) => !navigation.facilityStopIds.includes(id))}
          floor={floorChoice ?? view.positionFloorId}
          onFloor={setFloorChoice}
          focus={focus}
          hiddenFacilityKinds={hiddenKinds}
          onFloorPoint={tapping ? onFloorPoint : undefined}
          reducedMotion={reduced}
          onStatusChange={setMapStatus}
        />
      </Suspense>
    );

  useBixCue(navigationCue({ floorPending: confirm === 'floor', transitioning: liftOn, resumed: resumedOn, instructionKind: view?.current?.kind }));

  const lastLandmark = view === undefined || graph === undefined ? '' : describeNode(graph, view.positionNodeId);

  return (
    <>
      <NavigationView
        status={status}
        message={message}
        panel={panel}
        paused={paused}
        rerouting={rerouting}
        notice={notice}
        panelTab={panelTab}
        map={map}
        transition={
          liftOn && lift !== undefined ? (
            <LazyScene fallback={null}>
              <FloorTransition {...lift} />
            </LazyScene>
          ) : null
        }
        mapUnavailable={mapStatus === 'unavailable'}
        shownFilters={shown}
        filtersOpen={filtersOpen}
        tapping={tapping}
        onPanelTab={setPanelTab}
        onToggleFilter={(id) => {
          setShown((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));
        }}
        onToggleFilters={() => {
          setFiltersOpen((open) => !open);
        }}
        onReached={onReachedClick}
        onMore={() => {
          setSheet('more');
        }}
        onPause={() => {
          closeSheets();
          sessionStore.getState().setPaused(true);
        }}
        onResume={() => {
          setConfirm('resume');
        }}
        onContinue={() => {
          if (navigation !== null) sessionStore.getState().setNavigation(continueAfterArrival(navigation));
        }}
        onFinish={() => {
          sessionStore.getState().completeStep('navigate');
          navigateWithoutPause(() => void navigate('/done'));
        }}
        onCancelTap={() => {
          setTapping(false);
          setSheet('relocate');
        }}
        onBackToRoute={() => {
          leaving.current = true;
          sessionStore.getState().setNavigation(null);
          navigateWithoutPause(() => void navigate('/route'));
        }}
        onRetry={() => {
          setFailed(false);
          setAttempt((n) => n + 1);
        }}
      />

      <MoreSheet
        open={sheet === 'more'}
        onClose={closeSheets}
        canChange={(navigation?.order.length ?? 0) > 0}
        onSomewhereElse={() => {
          openRelocate(false);
        }}
        onSkip={() => {
          closeSheets();
          setConfirm('skip');
        }}
        onChangeNext={() => {
          setSheet('next');
        }}
        onFacility={() => {
          setFacilityMessage(undefined);
          setSheet('facility');
        }}
        onPause={() => {
          closeSheets();
          sessionStore.getState().setPaused(true);
        }}
      />
      <NextSheet
        open={sheet === 'next'}
        stops={stopChoices}
        onClose={closeSheets}
        onPick={(id) => {
          closeSheets();
          if (navigation === null || graph === undefined) return;
          recalc(() => apply(changeNext(graph, navigation, pref, id), () => `${placeName(id)} is now your next stop.`));
        }}
      />
      <FacilitySheet
        open={sheet === 'facility'}
        options={graph === undefined ? [] : facilityOptions(graph)}
        restaurants={sheet === 'facility' && data !== undefined && navigation !== null ? restaurantChoices(data, navigation, pref) : []}
        message={facilityMessage}
        onClose={closeSheets}
        onAdd={(type) => {
          if (navigation === null || graph === undefined) return;
          applyStop(addFacilityStop(graph, navigation, pref, type));
        }}
        onAddPlace={(placeId) => {
          if (navigation === null || graph === undefined) return;
          applyStop(addPlaceStop(graph, navigation, pref, placeId));
        }}
      />
      <RelocateSheet
        open={sheet === 'relocate'}
        state={loc}
        floors={data?.mall.map.floors ?? []}
        options={page.options}
        hiddenOptions={page.total - page.options.length}
        search={search}
        canTap={mapStatus === 'ready'}
        message={relocateMessage ?? (locationData === undefined && data !== undefined ? 'Landmarks could not be loaded. Close this and try again later.' : undefined)}
        onText={(text) => {
          dispatch({ type: 'edit', text });
        }}
        onFind={find}
        onSelect={(id) => {
          dispatch({ type: 'select', id });
        }}
        onUseSelected={() => {
          dispatch({ type: 'use-selected' });
        }}
        onPick={(candidate) => {
          dispatch({ type: 'pick', candidate });
        }}
        onConfirm={confirmRelocate}
        onReject={() => {
          dispatch({ type: 'reject' });
        }}
        onManual={(mode) => {
          setRelocateMessage(undefined);
          if (mode === 'tap') {
            setTapping(true);
            setSheet('none');
            return;
          }
          dispatch({ type: 'manual', mode });
        }}
        onFloor={(floor) => {
          dispatch({ type: 'floor', floor });
        }}
        onSearch={setSearch}
        onClose={() => {
          setResumeAfter(false);
          closeSheets();
        }}
      />

      <ConfirmDialog
        open={confirm === 'skip'}
        title="Skip this stop?"
        message={`${navigation?.order[0] === undefined ? 'It' : placeName(navigation.order[0])} will be removed from your route and the rest is recalculated.`}
        confirmLabel="Skip stop"
        cancelLabel="Keep it"
        onConfirm={doSkip}
        onCancel={() => {
          setConfirm('none');
        }}
      />
      <ConfirmDialog
        open={confirm === 'floor'}
        title={`Are you on ${panel?.floorChange?.toFloorName ?? 'the new floor'} now?`}
        message="Confirm the floor change so Bix can show the next part of your route."
        confirmLabel="Yes, I'm here"
        cancelLabel="Not yet"
        onConfirm={() => {
          setConfirm('none');
          reached();
        }}
        onCancel={() => {
          setConfirm('none');
        }}
      />
      <ConfirmDialog
        open={confirm === 'resume' && paused}
        title="Are you still here?"
        message={`Bix last saw you ${lastLandmark}.`}
        confirmLabel="Yes, I'm still here"
        cancelLabel="I've moved"
        onConfirm={() => {
          setConfirm('none');
          sessionStore.getState().setPaused(false);
          markResumed();
        }}
        onCancel={() => {
          setConfirm('none');
          openRelocate(true);
        }}
      />
    </>
  );
}
