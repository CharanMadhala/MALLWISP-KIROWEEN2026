// Dev page for the map (map.html, gallery mode only). The only UI sprint S3 adds.
import { useEffect, useMemo, useState } from 'react';

import { Button } from '../../../../ui/Button/Button';
import { loadFixtureMapData, loadRealMapData } from '../load-real-map-data';
import { MapView } from '../MapView';
import type { PerfSink, RenderInfoSample } from '../perf';
import type { FloorMode, MapMarker, RendererStatus } from '../types';
import { planDemoRoute } from './demo-route';
import styles from './MapDemo.module.css';

interface PerfResult {
  fps: number;
  frames: number;
  seconds: number;
}

interface MapPerfApi {
  firstFrameMs: number | null;
  probeMs: number | null;
  calls: number;
  triangles: number;
  renderFrame: number;
  status: RendererStatus;
  result: PerfResult | null;
  startPanTest: (durationMs: number) => Promise<PerfResult>;
}

declare global {
  interface Window {
    __mapPerf?: MapPerfApi;
  }
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setReduced(query.matches);
    query.addEventListener('change', on);
    return () => query.removeEventListener('change', on);
  }, []);
  return reduced;
}

/** Drags the map back and forth with synthetic pointer events for `durationMs` and reports renders per second. */
function runPanTest(api: MapPerfApi, durationMs: number): Promise<PerfResult> {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-renderer="webgl"] canvas');
  if (canvas === null) return Promise.reject(new Error('No map canvas to pan.'));
  const box = canvas.getBoundingClientRect();
  const cx = box.left + box.width / 2;
  const cy = box.top + box.height / 2;
  const fire = (type: string, x: number, y: number) =>
    canvas.dispatchEvent(new PointerEvent(type, { pointerId: 7, bubbles: true, clientX: x, clientY: y, buttons: type === 'pointerup' ? 0 : 1, isPrimary: true }));
  return new Promise((resolve) => {
    const startFrame = api.renderFrame;
    const t0 = performance.now();
    fire('pointerdown', cx, cy);
    const step = (now: number) => {
      const t = now - t0;
      if (t >= durationMs) {
        fire('pointerup', cx, cy);
        const seconds = t / 1000;
        // Let the last render land before reading the counter.
        requestAnimationFrame(() => {
          const frames = api.renderFrame - startFrame;
          const result = { fps: frames / seconds, frames, seconds };
          api.result = result;
          resolve(result);
        });
        return;
      }
      fire('pointermove', cx + Math.sin(t / 250) * 90, cy + Math.cos(t / 330) * 50);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

function createPerf(): PerfSink {
  const api: MapPerfApi = {
    firstFrameMs: null,
    probeMs: null,
    calls: 0,
    triangles: 0,
    renderFrame: 0,
    status: 'loading',
    result: null,
    startPanTest: (ms) => runPanTest(api, ms),
  };
  window.__mapPerf = api;
  return {
    firstFrame: (ms) => {
      api.firstFrameMs = ms;
    },
    probe: (ms) => {
      api.probeMs = ms;
    },
    renderInfo: (s: RenderInfoSample) => {
      api.calls = s.calls;
      api.triangles = s.triangles;
      api.renderFrame = s.frame;
    },
  };
}

function reportStatus(status: RendererStatus): void {
  if (window.__mapPerf !== undefined) window.__mapPerf.status = status;
}

export function MapDemo() {
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const reducedMotion = useReducedMotion();
  const [useFixture, setUseFixture] = useState(params.get('data') === 'fixture');
  const [floorMode, setFloorMode] = useState<FloorMode>(params.get('mode') === 'active-only' ? 'active-only' : 'stacked');
  const [routeOn, setRouteOn] = useState(params.get('route') !== '0');
  const [activeFloor, setActiveFloor] = useState(params.get('floor') ?? 'LGF');
  const [resetToken, setResetToken] = useState(0);

  const real = useMemo(() => loadRealMapData(), []);
  const fixture = useMemo(() => loadFixtureMapData(), []);
  const demo = useMemo(() => planDemoRoute(), []);
  const data = useFixture ? fixture : real;
  const floor = data.floors.some((f) => f.id === activeFloor) ? activeFloor : (data.floors[0]?.id ?? activeFloor);

  const markers = useMemo<MapMarker[]>(() => {
    if (useFixture) return [];
    const out: MapMarker[] = [];
    const start = real.nodes[demo.startNodeId];
    if (start !== undefined) out.push({ id: 'bix', kind: 'bix', floor: start.floor, x: start.x, y: start.y });
    demo.route.legs.forEach((leg, i) => {
      const n = real.nodes[leg.toNodeId];
      if (n !== undefined) out.push({ id: `stop-${leg.stopId}`, kind: 'destination', floor: n.floor, x: n.x, y: n.y, label: `Stop ${i + 1}` });
    });
    return out;
  }, [useFixture, real, demo]);

  const [perf] = useState<PerfSink>(createPerf);

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Map proof of concept (dev page)</h1>
      <p className={styles.note}>
        Hollow Moon Mall, prototype data, not affiliated with any real mall or brand. Not a product screen: the navigation screen is built in a later sprint.
      </p>
      <div className={styles.toolbar} role="group" aria-label="Map demo options">
        <Button size="sm" selected={floorMode === 'stacked'} aria-pressed={floorMode === 'stacked'} onClick={() => setFloorMode('stacked')}>
          Stacked floors
        </Button>
        <Button size="sm" selected={floorMode === 'active-only'} aria-pressed={floorMode === 'active-only'} onClick={() => setFloorMode('active-only')}>
          Active floor only
        </Button>
        <Button size="sm" selected={routeOn} aria-pressed={routeOn} disabled={useFixture} onClick={() => setRouteOn((v) => !v)}>
          Route
        </Button>
        <Button size="sm" selected={useFixture} aria-pressed={useFixture} onClick={() => setUseFixture((v) => !v)}>
          Fixture layout
        </Button>
        <Button size="sm" onClick={() => setResetToken((n) => n + 1)}>
          Reset camera
        </Button>
      </div>
      <MapView
        key={useFixture ? 'fixture' : 'real'}
        data={data}
        activeFloor={floor}
        onActiveFloorChange={setActiveFloor}
        floorMode={floorMode}
        {...(routeOn && !useFixture ? { route: demo.route } : {})}
        markers={markers}
        selectedStoreIds={useFixture || !routeOn ? [] : demo.stopIds}
        cameraResetToken={resetToken}
        reducedMotion={reducedMotion}
        frameProbe={params.get('probe') !== 'off'}
        perf={perf}
        onStatusChange={reportStatus}
      />
    </main>
  );
}
