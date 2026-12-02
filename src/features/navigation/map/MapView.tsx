import { Component, Suspense, lazy, useCallback, useEffect, useId, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { Button } from '../../../ui/Button/Button';
import { Icon } from '../../../ui/Icon/Icon';
import { bixMarkerOf, bixMarkerText } from './bix-marker';
import { checkWebGl2, decideRenderer } from './capability';
import { FallbackNotice } from './FallbackNotice';
import { FloorSideTabs, FloorSideView } from './FloorSideView';
import styles from './MapView.module.css';
import { Maximize, RotateCcw, RotateCw, ZoomIn, ZoomOut } from './map-icons';
import type { PerfSink } from './perf';
import { buildRouteGeometry, routeFloors, routePointCount } from './route-lines';
import type { CameraCommand } from './three/CameraRig';
import type { MapRendererProps, RendererStatus } from './types';

export const FRAME_LABEL = 'Schematic map, not an official floor plan';

// The only import of the Three.js renderer: a separate chunk that the production entry never loads.
const ThreeMapRenderer = lazy(() => import('./three/ThreeMapRenderer'));

export interface MapViewProps extends Omit<MapRendererProps, 'onStatusChange' | 'cameraResetToken'> {
  onStatusChange?: ((status: RendererStatus) => void) | undefined;
  /** Optional extra reset trigger from the parent (the view also has its own reset button). */
  cameraResetToken?: number | undefined;
  /** Run the short frame-time probe after the first frames and fall back when the device is too slow. Default true. */
  frameProbe?: boolean | undefined;
  perf?: PerfSink | undefined;
}

class RendererBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }
  override componentDidCatch(): void {
    this.props.onError();
  }
  override render(): ReactNode {
    return this.state.failed ? null : this.props.children;
  }
}

function canvasFactory(): { getContext: (id: string) => unknown } | null {
  return typeof document === 'undefined' ? null : document.createElement('canvas');
}

export function MapView(props: MapViewProps) {
  const { data, activeFloor, onActiveFloorChange, route, selectedStoreIds, onStatusChange, frameProbe = true } = props;
  const descId = useId();
  const [capability] = useState(() => checkWebGl2(canvasFactory));
  const [probeMs, setProbeMs] = useState<number | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [status, setStatus] = useState<RendererStatus>('loading');
  const [resetToken, setResetToken] = useState(0);
  const [command, setCommand] = useState<CameraCommand | undefined>(undefined);

  const choice = failed ? 'fallback' : decideRenderer(capability, probeMs);
  const effective: RendererStatus = choice === 'fallback' ? 'unavailable' : status;

  const perfSink = props.perf;
  const onProbe = useCallback(
    (ms: number) => {
      perfSink?.probe?.(ms);
      setProbeMs(ms);
    },
    [perfSink],
  );
  const report = useCallback(
    (next: RendererStatus) => {
      setStatus(next);
    },
    [setStatus],
  );
  useEffect(() => {
    onStatusChange?.(effective);
  }, [effective, onStatusChange]);

  const routeGeometry = useMemo(() => buildRouteGeometry(route, data.nodes), [route, data.nodes]);
  const stopFloors = useMemo(
    // Store IDs are ST-{floor}-{nnn} or KS-{floor}-{nn} (mall-data.md section 4).
    () => [...new Set(selectedStoreIds.map((id) => id.split('-')[1] ?? ''))].filter((f) => data.floors.some((x) => x.id === f)),
    [selectedStoreIds, data.floors],
  );
  const activeName = data.floors.find((f) => f.id === activeFloor)?.name ?? activeFloor;
  const storeCount = data.layouts[activeFloor]?.units.length ?? 0;
  const description = `Schematic three-quarter map of ${activeName} with ${storeCount} stores and kiosks${
    route === undefined ? '' : ' and the route line'
  }. It is a visual aid only. The steps list has every direction.`;

  const send = (type: CameraCommand['type']) => setCommand((c) => ({ id: (c?.id ?? 0) + 1, type }));
  const webgl = choice === 'webgl';
  const bixMarker = bixMarkerOf(props.markers);

  return (
    <section className={styles.map} aria-label="Mall map">
      <div className={styles.tabs}>
        <FloorSideTabs floors={data.floors} activeFloor={activeFloor} onActiveFloorChange={onActiveFloorChange} />
      </div>
      <div className={webgl ? styles.stage : `${styles.stage} ${styles.stageFallback}`}>
        <div
          className={styles.canvasWrap}
          role={webgl ? 'img' : undefined}
          aria-label={webgl ? `Map of ${activeName}` : undefined}
          aria-describedby={webgl ? descId : undefined}
          data-renderer={choice}
          data-status={effective}
          data-active-floor={activeFloor}
          data-route-points={routePointCount(routeGeometry, activeFloor)}
          data-route-floors={routeFloors(routeGeometry).join(',')}
        >
          {webgl ? (
            <RendererBoundary onError={() => setFailed(true)}>
              <Suspense fallback={<p className={styles.loading}>Loading the map…</p>}>
                <ThreeMapRenderer
                  {...props}
                  cameraResetToken={resetToken + (props.cameraResetToken ?? 0)}
                  onStatusChange={report}
                  command={command}
                  onFrameProbe={frameProbe ? onProbe : undefined}
                />
              </Suspense>
            </RendererBoundary>
          ) : (
            <div className={styles.fallback}>
              <FallbackNotice />
            </div>
          )}
        </div>
        <p id={descId} className={styles.srOnly}>
          {description}
        </p>
        {webgl && bixMarker !== undefined ? (
          <p className={styles.srOnly} data-testid="bix-marker">
            {bixMarkerText(bixMarker, data.floors.find((f) => f.id === bixMarker.floor)?.name ?? bixMarker.floor)}
          </p>
        ) : null}
        <div className={styles.side}>
          <FloorSideView floors={data.floors} activeFloor={activeFloor} stopFloors={stopFloors} onActiveFloorChange={onActiveFloorChange} />
        </div>
        {webgl ? (
          <div className={styles.controls} role="group" aria-label="Map view controls">
            <Button size="sm" iconOnly aria-label="Zoom in" onClick={() => send('zoom-in')}>
              <Icon icon={ZoomIn} />
            </Button>
            <Button size="sm" iconOnly aria-label="Zoom out" onClick={() => send('zoom-out')}>
              <Icon icon={ZoomOut} />
            </Button>
            <Button size="sm" iconOnly aria-label="Rotate left" onClick={() => send('rotate-left')}>
              <Icon icon={RotateCcw} />
            </Button>
            <Button size="sm" iconOnly aria-label="Rotate right" onClick={() => send('rotate-right')}>
              <Icon icon={RotateCw} />
            </Button>
            <Button size="sm" iconOnly aria-label="Reset view" onClick={() => setResetToken((n) => n + 1)}>
              <Icon icon={Maximize} />
            </Button>
          </div>
        ) : null}
        <p className={styles.frameLabel}>{FRAME_LABEL}</p>
      </div>
    </section>
  );
}
