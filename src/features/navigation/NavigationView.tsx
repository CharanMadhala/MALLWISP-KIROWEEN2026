import type { ReactNode } from 'react';

import { Badge } from '../../ui/Badge/Badge';
import { BixSprite } from '../../ui/BixSprite/BixSprite';
import { Button } from '../../ui/Button/Button';
import { Card } from '../../ui/Card/Card';
import { Chip } from '../../ui/Chip/Chip';
import { Icon } from '../../ui/Icon/Icon';
import { ArrowLeft, Ellipsis, Flag, Footprints, Layers, List, Menu, Navigation, Pause, Play, RefreshCw, TriangleAlert } from '../../ui/icons';
import { NightScope } from '../../ui/layout/NightScope';
import { Loader } from '../../ui/Loader/Loader';
import { Notice } from '../../ui/Notice/Notice';
import { FacilitySticker } from '../../ui/FacilitySticker/FacilitySticker';
import { StoreSticker } from '../../ui/StoreSticker/StoreSticker';
import { Tabs } from '../../ui/Tabs/Tabs';
import { FACILITY_FILTERS } from './model';
import type { PanelModel } from './model';
import styles from './NavigationScreen.module.css';
import { StepsList } from './StepsList';

export interface NavigationViewProps {
  status: 'loading' | 'error' | 'ready' | 'invalid';
  message: string | undefined;
  panel: PanelModel | undefined;
  paused: boolean;
  rerouting: boolean;
  /** One short sentence about the last action (a skipped stop, an added stop, a failed change). */
  notice: { tone: 'info' | 'warning'; text: string } | undefined;
  panelTab: 'next' | 'steps';
  /** The lazy map, or null while it loads or when no map is wanted. */
  map: ReactNode;
  /** The lazy lift scene shown for a moment after a floor change is confirmed, or null. */
  transition?: ReactNode;
  mapUnavailable: boolean;
  shownFilters: readonly string[];
  filtersOpen: boolean;
  tapping: boolean;
  onPanelTab: (tab: 'next' | 'steps') => void;
  onToggleFilter: (id: string) => void;
  onToggleFilters: () => void;
  onReached: () => void;
  onMore: () => void;
  onPause: () => void;
  onResume: () => void;
  onContinue: () => void;
  onFinish: () => void;
  onCancelTap: () => void;
  onBackToRoute: () => void;
  onRetry: () => void;
}

function Filters(props: NavigationViewProps) {
  return (
    <div className={styles.filters}>
      <Button
        size="sm"
        className={styles.filterBtn}
        leadingIcon={<Icon icon={Menu} />}
        aria-expanded={props.filtersOpen}
        aria-controls="map-filters"
        onClick={props.onToggleFilters}
      >
        Show on map
      </Button>
      <div id="map-filters" className={props.filtersOpen ? `${styles.chips} ${styles.chipsOpen}` : styles.chips} role="group" aria-label="Show on map">
        {FACILITY_FILTERS.map((filter) => (
          <Chip
            key={filter.id}
            pressed={props.shownFilters.includes(filter.id)}
            icon={filter.art === undefined ? undefined : <FacilitySticker kind={filter.art} size="xs" />}
            onClick={() => {
              props.onToggleFilter(filter.id);
            }}
          >
            {filter.label}
          </Chip>
        ))}
      </div>
    </div>
  );
}

function Arrived({ panel, onContinue, onFinish }: { panel: PanelModel; onContinue: () => void; onFinish: () => void }) {
  const arrived = panel.arrived;
  if (arrived === undefined) return null;
  return (
    <div className={styles.arrived} data-testid="arrived">
      {arrived.art !== undefined ? (
        <FacilitySticker kind={arrived.art} size="md" />
      ) : (
        <StoreSticker storeId={arrived.storeId} name={arrived.stopName} group={arrived.group} size="md" />
      )}
      <h2 className="h2">{arrived.exit ? 'Exit reached' : arrived.facility ? 'Stop reached' : 'Store reached'}</h2>
      <p>
        You've reached <b>{arrived.stopName}</b> · {arrived.floorName}.
        {arrived.exit ? ' Your shopping is done.' : arrived.facility ? '' : ' Your shopping checklist for this store comes next.'}
      </p>
      {arrived.last ? (
        <Button variant="primary" block size="lg" leadingIcon={<Icon icon={Flag} />} onClick={onFinish}>
          {arrived.exit ? 'Back to summary' : 'Finish'}
        </Button>
      ) : (
        <Button variant="primary" block size="lg" leadingIcon={<Icon icon={Navigation} />} onClick={onContinue}>
          Next stop
        </Button>
      )}
    </div>
  );
}

function PanelBody(props: NavigationViewProps & { panel: PanelModel }) {
  const { panel } = props;
  return (
    <>
      <Tabs
        ariaLabel="Panel view"
        idPrefix="nav-panel"
        items={[
          { id: 'next', label: <><Icon icon={Navigation} />Next step</> },
          { id: 'steps', label: <><Icon icon={List} />Steps list</> },
        ]}
        selectedId={props.panelTab}
        onChange={(id) => {
          props.onPanelTab(id === 'steps' ? 'steps' : 'next');
        }}
        panelIdFor={(id) => `nav-panel-${id}`}
      />

      {props.panelTab === 'steps' ? (
        <div role="tabpanel" id="nav-panel-steps" aria-labelledby="nav-panel-tab-steps">
          <StepsList steps={panel.steps} />
        </div>
      ) : (
        <div role="tabpanel" id="nav-panel-next" aria-labelledby="nav-panel-tab-next" className={styles.next}>
          {props.transition ?? null}
          {props.rerouting ? (
            <div className={styles.rerouting} data-testid="rerouting">
              <Loader label="Rerouting" />
              <p>Recalculating the rest of your route…</p>
            </div>
          ) : null}
          {props.notice !== undefined ? (
            <Notice variant={props.notice.tone === 'warning' ? 'warning' : 'info'} icon={<Icon icon={props.notice.tone === 'warning' ? TriangleAlert : Ellipsis} />}>
              {props.notice.text}
            </Notice>
          ) : null}
          {panel.arrived !== undefined ? (
            <Arrived panel={panel} onContinue={props.onContinue} onFinish={props.onFinish} />
          ) : panel.finished ? (
            <div className={styles.arrived}>
              <h2 className="h2">No stops left</h2>
              <p>Every stop on your route is done or skipped.</p>
              <Button variant="primary" block size="lg" leadingIcon={<Icon icon={Flag} />} onClick={props.onFinish}>
                Finish
              </Button>
            </div>
          ) : (
            <>
              <div className={styles.badges}>
                <Badge>
                  <Icon icon={Layers} />
                  {panel.floorLabel}
                </Badge>
                {panel.nextStopLabel !== undefined ? <Badge variant="accent">{panel.nextStopLabel}</Badge> : null}
              </div>
              <div className={styles.instrRow}>
                <span key={panel.stepIndex} className={styles.hop} data-testid="bix-hop">
                  <BixSprite pose={panel.pose} size={64} decorative />
                </span>
                <p className={styles.instr} data-testid="instruction">
                  {panel.instruction}
                </p>
              </div>
              <div className={styles.badges}>
                {panel.distanceLabel !== undefined ? (
                  <Badge>
                    <Icon icon={Footprints} />
                    {panel.distanceLabel}
                  </Badge>
                ) : null}
                {panel.thenLabel !== undefined ? <Badge>{panel.thenLabel}</Badge> : null}
              </div>
              <Button variant="primary" block size="lg" leadingIcon={<Icon icon={Flag} />} blocked={props.rerouting} onClick={props.onReached}>
                I've reached the checkpoint
              </Button>
              <Button variant="ghost" block leadingIcon={<Icon icon={Ellipsis} />} onClick={props.onMore}>
                More actions
              </Button>
            </>
          )}
        </div>
      )}

      <div className={styles.meta}>
        <span>
          <b>{panel.stopsLeft === 1 ? '1 stop left' : `${String(panel.stopsLeft)} stops left`}</b> · {panel.totalsLabel}
        </span>
        <Button variant="ghost" size="sm" leadingIcon={<Icon icon={Pause} />} onClick={props.onPause}>
          Pause
        </Button>
      </div>
    </>
  );
}

/** Screens 9 and 10 without state of its own, so every state can be rendered and tested. */
export function NavigationView(props: NavigationViewProps): ReactNode {
  const { status, panel } = props;
  return (
    <>
      <h1 className={styles.srOnly} tabIndex={-1}>
        Navigation
      </h1>
      {status === 'loading' ? (
        <div className={styles.working} aria-live="polite">
          <Loader label="Loading your route" />
          <span>Bix is opening the mall map…</span>
        </div>
      ) : null}
      {status === 'error' || status === 'invalid' ? (
        <div className={styles.problem}>
          <Notice
            variant="error"
            icon={<Icon icon={TriangleAlert} />}
            title={status === 'invalid' ? 'Your saved navigation could not be used' : 'The mall map did not load'}
          >
            {props.message ?? 'Your list and choices are safe.'} Go back to your route to start navigation again.
          </Notice>
          <div className={styles.row}>
            {status === 'error' ? (
              <Button variant="primary" leadingIcon={<Icon icon={RefreshCw} />} onClick={props.onRetry}>
                Try again
              </Button>
            ) : null}
            <Button variant={status === 'error' ? 'ghost' : 'primary'} leadingIcon={<Icon icon={ArrowLeft} />} onClick={props.onBackToRoute}>
              Back to my route
            </Button>
          </div>
        </div>
      ) : null}
      {status === 'ready' && panel !== undefined ? (
        <div className={props.paused ? `${styles.navwrap} ${styles.isPaused}` : styles.navwrap}>
          {/* The instructions come first in reading order (S11, option S); CSS keeps the map on the left on laptops. */}
          <aside className={styles.panel} aria-label="Instructions">
            <Card>
              <div className={styles.panelBody}>
                <PanelBody {...props} panel={panel} />
              </div>
            </Card>
            <p className={styles.honesty}>Schematic map, not an official floor plan. MallWisp does not track you: your position is the last checkpoint you confirmed.</p>
          </aside>
          <section className={styles.mapCol} aria-label="Map">
            <NightScope className={styles.mapBox}>
              {props.mapUnavailable ? (
                <p className={styles.mapNote} role="status">
                  The map is not available on this device. Your steps list has every direction.
                </p>
              ) : null}
              {props.map}
              {props.tapping ? (
                <div className={styles.tapBar} role="status">
                  <span>Tap the map where you are.</span>
                  <Button size="sm" onClick={props.onCancelTap}>
                    Cancel
                  </Button>
                </div>
              ) : null}
              {props.paused ? (
                <div className={styles.overlay} data-testid="paused">
                  <Card>
                    <div className={styles.pausedBody}>
                      <BixSprite pose="resting" size={96} decorative />
                      <h2 className="h2">Journey paused</h2>
                      <p className="body-sm">Your progress and shopping list are saved. When you're ready, confirm where you are.</p>
                      <Button variant="primary" leadingIcon={<Icon icon={Play} />} onClick={props.onResume}>
                        Resume journey
                      </Button>
                    </div>
                  </Card>
                </div>
              ) : null}
            </NightScope>
            {props.mapUnavailable ? null : <Filters {...props} />}
          </section>
        </div>
      ) : null}
    </>
  );
}
