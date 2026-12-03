import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { navigateWithoutPause } from '../../app/navigation-state';
import { sessionStore, useSession } from '../../app/session-store';
import { loadTripData, stopsForTrip } from '../route-summary/trip-data';
import type { TripData } from '../route-summary/trip-data';
import { PlanningView } from './PlanningView';
import { runPlanner } from './planner';
import type { PlannerRun } from './planner';
import { usePlanner } from './usePlanner';
import type { SceneVariant } from './scene/PlanningScene';

const SCENE_KEY = 'mallwisp.planning-scene';

/** S12: ?scene=a|b|c picks the planning scene while the owner compares them; the pick is kept for this tab. */
function sceneFromUrl(search: string): SceneVariant {
  const asked = new URLSearchParams(search).get('scene');
  try {
    if (asked === 'a' || asked === 'b' || asked === 'c') {
      globalThis.sessionStorage.setItem(SCENE_KEY, asked);
      return asked;
    }
    const kept = globalThis.sessionStorage.getItem(SCENE_KEY);
    return kept === 'b' || kept === 'c' ? kept : 'a';
  } catch {
    return asked === 'b' || asked === 'c' ? asked : 'a';
  }
}

interface RunProps {
  run: PlannerRun;
  data: TripData;
  groups: Readonly<Record<string, string | undefined>>;
  onChangeStart: () => void;
  onChangeStores: () => void;
  onSeeRoute: () => void;
  onRetry: () => void;
  scene: SceneVariant;
}

function PlanningRun({ run, data, groups, onChangeStart, onChangeStores, onSeeRoute, onRetry, scene }: RunProps) {
  const { stage, status, skip } = usePlanner(run);
  const floorNames = useMemo(() => Object.fromEntries([...data.graph.floors.values()].map((floor) => [floor.id, floor.name])), [data]);
  const sceneFloors = useMemo(() => [...data.graph.floors.values()].map((floor) => ({ id: floor.id, name: floor.name })), [data]);
  return (
    <PlanningView
      status="ready"
      run={run}
      stage={stage}
      planner={status}
      floorNames={floorNames}
      groups={groups}
      onSkip={skip}
      onSeeRoute={onSeeRoute}
      onChangeStart={onChangeStart}
      onChangeStores={onChangeStores}
      onRetry={onRetry}
      sceneVariant={scene}
      sceneFloors={sceneFloors}
    />
  );
}

/** Screen 5: plans the route from the session, shows the real stages, and opens Screen 8 on "See my route". */
export function PlanningScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const [scene] = useState(() => sceneFromUrl(location.search));
  const items = useSession((state) => state.shoppingList);
  const chosen = useSession((state) => state.chosenProducts);
  const start = useSession((state) => state.start);
  const preference = useSession((state) => state.preference);
  const manualOrder = useSession((state) => state.manualOrder);
  const removedStoreIds = useSession((state) => state.removedStoreIds);
  const [data, setData] = useState<TripData | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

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

  const planned = useMemo(() => {
    if (data === undefined) return undefined;
    const { stops, groups } = stopsForTrip(data, items, chosen);
    if (start === null) return undefined;
    const run = runPlanner(data.graph, { stops, startNodeId: start.nodeId, preference, manualOrder, removedStoreIds });
    return { run, groups };
  }, [data, items, chosen, start, preference, manualOrder, removedStoreIds]);

  const goStart = () => {
    navigateWithoutPause(() => void navigate('/start'));
  };
  const retry = () => {
    setFailed(false);
    setAttempt((n) => n + 1);
  };

  if (data === undefined || planned === undefined) {
    return (
      <PlanningView
        status={failed ? 'error' : 'loading'}
        run={undefined}
        stage={0}
        planner="running"
        floorNames={{}}
        groups={{}}
        onSkip={() => undefined}
        onSeeRoute={() => undefined}
        onChangeStart={goStart}
        onChangeStores={() => undefined}
        onRetry={retry}
        sceneVariant={scene}
      />
    );
  }

  return (
    <PlanningRun
      key={`${String(attempt)}:${start?.nodeId ?? ''}:${preference}:${Object.values(chosen).flat().join(',')}`}
      run={planned.run}
      data={data}
      groups={planned.groups}
      onChangeStart={goStart}
      onChangeStores={() => {
        navigateWithoutPause(() => void navigate('/discover'));
      }}
      onSeeRoute={() => {
        sessionStore.getState().completePlanning();
        navigateWithoutPause(() => void navigate('/route'));
      }}
      onRetry={retry}
      scene={scene}
    />
  );
}
