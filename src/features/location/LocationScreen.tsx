import { Suspense, lazy, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { navigateWithoutPause } from '../../app/navigation-state';
import { sessionStore } from '../../app/session-store';
import { snapToNode } from '../../domain/location';
import type { Candidate } from '../../domain/location';
import { getAssistantSessionId } from '../assistant/http-service';
import type { Point } from '../navigation/map/types';
import { listOptionsPage } from './list-options';
import { loadLocationData } from './location-data';
import type { LocationData } from './location-data';
import { resolveText } from './location-flow';
import { createHttpLocationService } from './location-service';
import type { LocationService } from './location-service';
import { initialState, reduce } from './location-state';
import { LocationView } from './LocationView';

const LocationMap = lazy(() => import('./LocationMap'));

function prefersReducedMotion(): boolean {
  return typeof globalThis.matchMedia === 'function' && globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const MAX_TAP_LABEL_M = 15;

function nearestName(data: LocationData, floor: string, x: number, y: number): string | undefined {
  let best: { name: string; d: number } | undefined;
  for (const entry of data.index.entries) {
    const c = entry.candidate;
    if (c.floor !== floor) continue;
    const d = Math.hypot(c.x - x, c.y - y);
    if (best === undefined || d < best.d) best = { name: c.name, d };
  }
  // A name more than 15 m away would mislead, so the label falls back to the floor.
  return best !== undefined && best.d <= MAX_TAP_LABEL_M ? best.name : undefined;
}

function createService(): LocationService {
  return createHttpLocationService({ fetchFn: (input, init) => globalThis.fetch(input, init), sessionId: getAssistantSessionId() });
}

/** Screen 7: connects the resolver, the AI service, the map and the session to the view. */
export function LocationScreen({ service }: { service?: LocationService }) {
  const navigate = useNavigate();
  const [data, setData] = useState<LocationData | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [state, dispatch] = useReducer(reduce, undefined, () => initialState('LGF'));
  const [search, setSearch] = useState('');
  const [tapMessage, setTapMessage] = useState<string | undefined>(undefined);
  const [svc] = useState<LocationService>(() => service ?? createService());
  const counter = useRef(0);
  const [reduced] = useState(prefersReducedMotion);

  useEffect(() => {
    let current = true;
    loadLocationData().then(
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

  const status = data !== undefined ? 'ready' : failed ? 'error' : 'loading';
  const floors = useMemo(() => data?.index.floors ?? [], [data]);
  const page = useMemo(() => (data === undefined ? { options: [], total: 0 } : listOptionsPage(data.index, state.floor, search)), [data, state.floor, search]);

  function find() {
    if (data === undefined) return;
    counter.current += 1;
    setTapMessage(undefined);
    const key = `a${String(counter.current)}`;
    void resolveText(state.text, data.index, svc, key, () => {
      dispatch({ type: 'resolving' });
    }).then((action) => {
      dispatch(action);
    });
  }

  function onFloorPoint(floor: string, point: Point) {
    if (data === undefined) return;
    const snapped = snapToNode(point, floor, data.snapNodes);
    const node = snapped === undefined ? undefined : data.mall.map.nodes[snapped.nodeId];
    if (snapped === undefined || node === undefined) {
      setTapMessage('There is no walkable spot close to where you tapped. Tap nearer a corridor, or choose from the list.');
      return;
    }
    setTapMessage(undefined);
    const near = nearestName(data, floor, node.x, node.y);
    const floorName = floors.find((f) => f.id === floor)?.shortName ?? floor;
    const candidate: Candidate = {
      kind: 'landmark',
      id: `TAP-${snapped.nodeId}`,
      name: near === undefined ? `A spot on ${floorName}` : `A spot near ${near}`,
      floor,
      description: `The walkable point closest to where you tapped on ${floorName}.`,
      nodeId: snapped.nodeId,
      x: node.x,
      y: node.y,
    };
    dispatch({ type: 'pick', candidate });
  }

  function confirm() {
    const chosen = state.chosen;
    if (chosen === undefined || data === undefined) return;
    const floorName = floors.find((f) => f.id === chosen.floor)?.shortName ?? chosen.floor;
    sessionStore.getState().setStart({ nodeId: chosen.nodeId, label: `${chosen.name}, ${floorName}`.slice(0, 120), floor: chosen.floor });
    navigateWithoutPause(() => void navigate('/planning'));
  }

  const map =
    data === undefined ? null : (
      <Suspense fallback={<p>Loading the map…</p>}>
        <LocationMap
          data={data.mall.map}
          floor={state.floor}
          chosen={state.chosen}
          tappable={state.manual === 'tap'}
          reducedMotion={reduced}
          onFloor={(floor) => {
            dispatch({ type: 'floor', floor });
          }}
          onFloorPoint={onFloorPoint}
        />
      </Suspense>
    );

  return (
    <LocationView
      status={status}
      state={state}
      floors={floors}
      options={page.options}
      hiddenOptions={page.total - page.options.length}
      search={search}
      tapMessage={tapMessage}
      map={map}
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
      onConfirm={confirm}
      onReject={() => {
        dispatch({ type: 'reject' });
      }}
      onManual={(mode) => {
        setTapMessage(undefined);
        dispatch({ type: 'manual', mode });
      }}
      onFloor={(floor) => {
        dispatch({ type: 'floor', floor });
      }}
      onSearch={setSearch}
      onBack={() => {
        void navigate('/discover');
      }}
      onRetry={() => {
        setFailed(false);
        setAttempt((n) => n + 1);
      }}
    />
  );
}
