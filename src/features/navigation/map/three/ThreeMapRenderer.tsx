// The lazy-loaded 3D renderer. Default export on purpose: React.lazy needs it. Only this folder imports three.
import { Canvas, addAfterEffect, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';

import { floorVisibility } from '../floor-visibility';
import { buildFloorGeometry } from '../geometry';
import { FRAME_PROBE_FRAMES, median } from '../capability';
import { MAP_COLOURS } from '../map-colours';
import type { PerfSink } from '../perf';
import { buildRouteGeometry } from '../route-lines';
import type { MapRendererProps } from '../types';
import { CameraRig } from './CameraRig';
import type { CameraCommand } from './CameraRig';
import { FloorMesh } from './FloorMesh';
import { MarkerLayer } from './MarkerLayer';
import { RouteLine } from './RouteLine';
import { disposeTextures } from './textures';
import type { ViewState } from './camera-state';

export interface ThreeMapRendererProps extends MapRendererProps {
  command?: CameraCommand | undefined;
  /** Receives the median frame time of the first warm frames, for the automatic fallback decision. */
  onFrameProbe?: ((medianMs: number) => void) | undefined;
  perf?: PerfSink | undefined;
}

function useFontsReady(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    void Promise.all([document.fonts.load('600 26px Inter'), document.fonts.load('700 19px Inter')])
      .catch(() => undefined)
      .then(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return ready;
}

function usePageVisible(): boolean {
  const [visible, setVisible] = useState(() => document.visibilityState !== 'hidden');
  useEffect(() => {
    const on = () => setVisible(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);
  return visible;
}

/** First-frame time, render counters and the warm-frame probe. Drives a few extra frames at start, then stops. */
function FrameMonitor({ onReady, onFrameProbe, perf, mountedAt }: { onReady: () => void; onFrameProbe?: ((ms: number) => void) | undefined; perf?: PerfSink | undefined; mountedAt: number }) {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const state = useRef({ first: false, last: 0, deltas: [] as number[], probed: false });

  useEffect(() => {
    return addAfterEffect(() => {
      const s = state.current;
      const now = performance.now();
      if (!s.first) {
        s.first = true;
        perf?.firstFrame(now - mountedAt);
        onReady();
      } else if (!s.probed) {
        s.deltas.push(now - s.last);
        if (s.deltas.length >= FRAME_PROBE_FRAMES) {
          s.probed = true;
          // The first few frames include shader compilation, so only the later ones count.
          onFrameProbe?.(median(s.deltas.slice(Math.floor(FRAME_PROBE_FRAMES / 3))));
        }
      }
      s.last = now;
      if (!s.probed) invalidate();
      const info = gl.info;
      perf?.renderInfo({ calls: info.render.calls, triangles: info.render.triangles, frame: info.render.frame });
    });
  }, [gl, invalidate, onReady, onFrameProbe, perf, mountedAt]);
  return null;
}

/**
 * Drops the render resolution to 75% while the camera moves and restores it 250 ms after it stops (R3F `regress`),
 * so a settled map is pixel-identical and only motion is cheaper. It only acts on high-density screens (phones), where
 * 75% is still above 1 device pixel per CSS pixel and is hard to notice; at density 1 it would only blur.
 */
function AdaptiveResolution() {
  const current = useThree((s) => s.performance.current);
  const initialDpr = useThree((s) => s.viewport.initialDpr);
  const setDpr = useThree((s) => s.setDpr);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (initialDpr <= 1) return;
    setDpr(initialDpr * current);
    invalidate();
  }, [current, initialDpr, setDpr, invalidate]);
  return null;
}

function ContextWatcher({ onLost }: { onLost: () => void }) {
  const dom = useThree((s) => s.gl.domElement);
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      onLost();
    };
    dom.addEventListener('webglcontextlost', handler);
    return () => dom.removeEventListener('webglcontextlost', handler);
  }, [dom, onLost]);
  return null;
}

const NO_HIDDEN: readonly string[] = [];

export default function ThreeMapRenderer({
  data,
  activeFloor,
  floorMode,
  route,
  markers,
  hiddenFacilityKinds = NO_HIDDEN,
  selectedStoreIds,
  cameraResetToken,
  reducedMotion,
  onStatusChange,
  onFloorPoint,
  focus,
  command,
  onFrameProbe,
  perf,
}: ThreeMapRendererProps) {
  const fontsReady = useFontsReady();
  const visible = usePageVisible();
  const [mountedAt] = useState(() => performance.now());
  const [view] = useState<ViewState>(() => ({ distance: 100, fitDistance: 100 }));

  const geometries = useMemo(
    () => data.floors.map((f) => buildFloorGeometry(data.layouts[f.id] ?? emptyLayout(f.id), { extent: data.extent, heights: data.heights })),
    [data],
  );
  const visibility = useMemo(() => floorVisibility(data.floors, activeFloor, floorMode), [data.floors, activeFloor, floorMode]);
  const routeGeometry = useMemo(() => buildRouteGeometry(route, data.nodes), [route, data.nodes]);
  const selected = useMemo(() => new Set(selectedStoreIds), [selectedStoreIds]);
  const orderOf = useMemo(() => new Map(data.floors.map((f) => [f.id, f.order])), [data.floors]);
  const floorY = useMemo(() => (id: string) => (orderOf.get(id) ?? 0) * data.heights.floorToFloorM, [orderOf, data.heights.floorToFloorM]);
  const floorOrder = useMemo(() => (id: string) => orderOf.get(id) ?? 0, [orderOf]);
  const activeGeometry = geometries.find((g) => g.floor === activeFloor);

  useEffect(() => () => disposeTextures(), []);

  return (
    <Canvas
      frameloop={visible ? 'demand' : 'never'}
      dpr={[1, 2]}
      performance={{ min: 0.75, max: 1, debounce: 250 }}
      camera={{ fov: 40, near: 1, far: 2500 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      style={{ width: '100%', height: '100%', display: 'block' }}
      onCreated={({ gl }) => {
        gl.setClearColor(MAP_COLOURS.bg);
      }}
    >
      <color attach="background" args={[MAP_COLOURS.bg]} />
      <ambientLight intensity={1.9} />
      <directionalLight position={[-60, 120, 80]} intensity={1.6} />
      <FrameMonitor onReady={() => onStatusChange('ready')} onFrameProbe={onFrameProbe} perf={perf} mountedAt={mountedAt} />
      <AdaptiveResolution />
      <ContextWatcher onLost={() => onStatusChange('unavailable')} />
      <CameraRig
        extent={data.extent}
        floorY={floorY(activeFloor)}
        resetToken={cameraResetToken}
        reducedMotion={reducedMotion}
        command={command}
        focus={focus}
        view={view}
      />
      {geometries.map((g) => {
        const v = visibility.find((x) => x.floor === g.floor);
        if (v === undefined || v.detail === 'hidden') return null;
        return (
          <FloorMesh
            key={g.floor}
            geometry={g}
            y={floorY(g.floor)}
            detail={v.detail}
            opacity={v.opacity}
            stores={data.stores}
            selectedStoreIds={selected}
            hasRoute={route !== undefined}
          />
        );
      })}
      <RouteLine geometry={routeGeometry} floorY={floorY} visibility={visibility} floorOrder={floorOrder} fontsReady={fontsReady} />
      {onFloorPoint !== undefined ? (
        // A transparent plane over the active floor. R3F only reports a click when the pointer barely moved, so drags still orbit.
        <mesh
          position={[data.extent.widthM / 2, floorY(activeFloor) + 0.3, data.extent.depthM / 2]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={(event) => {
            event.stopPropagation();
            onFloorPoint(activeFloor, { x: event.point.x, y: event.point.z });
          }}
        >
          <planeGeometry args={[data.extent.widthM, data.extent.depthM]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      ) : null}
      {activeGeometry !== undefined ? (
        <MarkerLayer
          geometry={activeGeometry}
          y={floorY(activeFloor)}
          stores={data.stores}
          selectedStoreIds={selected}
          hasRoute={route !== undefined}
          markers={markers}
          hiddenFacilityKinds={hiddenFacilityKinds}
          view={view}
          fontsReady={fontsReady}
        />
      ) : null}
    </Canvas>
  );
}

function emptyLayout(floor: string) {
  return { floor, corridors: [], voids: [], gardens: [], fireCores: [], units: [], landmarks: [], pillars: [] };
}
