import { useRef } from 'react';
import type { ReactNode } from 'react';
import type { ConnectorView, FloorSectionView, RoutePlanError, RouteViewModel, StopView } from '../../domain/route-plan';
import { Badge } from '../../ui/Badge/Badge';
import { Button } from '../../ui/Button/Button';
import { Card } from '../../ui/Card/Card';
import { Icon } from '../../ui/Icon/Icon';
import { ArrowLeft, ChevronDown, ChevronUp, Footprints, LocateFixed, Navigation, RefreshCw, Replace, Trash2, TrendingDown, TrendingUp, TriangleAlert } from '../../ui/icons';
import { Eyebrow } from '../../ui/layout/Eyebrow';
import { NightScope } from '../../ui/layout/NightScope';
import { Loader } from '../../ui/Loader/Loader';
import { Notice } from '../../ui/Notice/Notice';
import { RadioGroup } from '../../ui/RadioGroup/RadioGroup';
import { StoreSticker } from '../../ui/StoreSticker/StoreSticker';
import { Tile } from '../../ui/Tile/Tile';
import { HoverHint } from '../../ui/HoverHint/HoverHint';

/** What each stop button does (S12): hover bubbles on laptops, the written legend on touch screens. */
const STOP_TOOL_TEXT = { up: 'Move up one stop', down: 'Move down one stop', switch: 'Switch to another store', remove: 'Remove this stop' } as const;

/** Shown on touch screens, which have no hover, above the stops. */
function StopToolLegend() {
  return (
    <p className={styles.toolLegend}>
      <span><Icon icon={ChevronUp} /><Icon icon={ChevronDown} /> Move a stop up or down</span>
      <span><Icon icon={Replace} /> {STOP_TOOL_TEXT.switch}</span>
      <span><Icon icon={Trash2} /> {STOP_TOOL_TEXT.remove}</span>
    </p>
  );
}
import type { Preference } from '../../app/session-schema';
import styles from './RouteSummaryScreen.module.css';
import { useRevealOnScroll } from './reveal-on-scroll';

export const PREFERENCE_OPTIONS: { value: Preference; label: string }[] = [
  { value: 'escalator', label: 'Escalators' },
  { value: 'lift', label: 'Lifts' },
  { value: 'stairs', label: 'Public stairs' },
];

/** A store that is still on the trip, for the list shown when no route can be drawn. */
export interface TripStop {
  storeId: string;
  storeName: string;
  floorName: string;
  itemNames: readonly string[];
}

export type RouteOutcome =
  | { ok: true; view: RouteViewModel; orderedStoreIds: readonly string[] }
  | { ok: false; error: RoutePlanError };

export interface RouteSummaryViewProps {
  status: 'loading' | 'error' | 'ready';
  outcome: RouteOutcome | undefined;
  startLabel: string;
  preference: Preference;
  manual: boolean;
  recalculating: boolean;
  /** Names of the items bought at each store, by store id. */
  itemNames: Readonly<Record<string, readonly string[]>>;
  groups: Readonly<Record<string, string | undefined>>;
  tripStops: readonly TripStop[];
  /** Stores left on the trip (not removed). The last one cannot be removed. */
  remainingCount: number;
  /** Notice about stores that are not on the map and were left out. */
  unroutedNames: readonly string[];
  /** The lazy mini map, or null on phones. */
  map: ReactNode;
  onPreference: (preference: Preference) => void;
  onMove: (storeId: string, direction: -1 | 1) => void;
  onBestOrder: () => void;
  onRemove: (storeId: string) => void;
  onSwitchStore: (storeId: string) => void;
  onChangeStart: () => void;
  onStart: () => void;
  onBack: () => void;
  onRetry: () => void;
}

function Connector({ connector }: { connector: ConnectorView }) {
  return (
    <span className={styles.transfer} data-reveal>
      <Icon icon={connector.direction === 'up' ? TrendingUp : TrendingDown} />
      {connector.text}
    </span>
  );
}

function StopCard(props: {
  stop: StopView;
  total: number;
  group: string | undefined;
  items: readonly string[];
  canRemove: boolean;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
  onSwitch: () => void;
}) {
  const { stop } = props;
  return (
    <>
      <span className={styles.walk} data-reveal>
        <Icon icon={Footprints} />
        {stop.addedDistanceM === 0 ? 'Right next to the last point' : `Walk ${String(stop.addedDistanceM)} m`}
      </span>
      <article className={styles.stop} data-reveal data-store-id={stop.storeId} aria-label={`Stop ${String(stop.order)}: ${stop.storeName}`}>
        <Card>
          <div className={styles.stopRow}>
            <span className={styles.num}>{stop.order}</span>
            <span className={styles.stickerBox}>
              <StoreSticker storeId={stop.storeId} name={stop.storeName} group={props.group} size="sm" />
            </span>
            <div className={styles.stopBody}>
              <b>{stop.storeName}</b>
              <p className="body-sm">{props.items.join(', ')}</p>
            </div>
            <div className={styles.tools}>
              <HoverHint text={STOP_TOOL_TEXT.up}>
                <Button variant="ghost" size="sm" iconOnly aria-label={`Move ${stop.storeName} up`} disabled={stop.order === 1} onClick={() => { props.onMove(-1); }}>
                  <Icon icon={ChevronUp} />
                </Button>
              </HoverHint>
              <HoverHint text={STOP_TOOL_TEXT.down}>
                <Button variant="ghost" size="sm" iconOnly aria-label={`Move ${stop.storeName} down`} disabled={stop.order === props.total} onClick={() => { props.onMove(1); }}>
                  <Icon icon={ChevronDown} />
                </Button>
              </HoverHint>
              <HoverHint text={STOP_TOOL_TEXT.switch}>
                <Button variant="ghost" size="sm" iconOnly aria-label={`Switch store for ${stop.storeName}`} onClick={props.onSwitch}>
                  <Icon icon={Replace} />
                </Button>
              </HoverHint>
              <HoverHint text={STOP_TOOL_TEXT.remove}>
                <Button variant="ghost" size="sm" iconOnly aria-label={`Remove ${stop.storeName}`} blocked={!props.canRemove} onClick={props.onRemove}>
                  <Icon icon={Trash2} />
                </Button>
              </HoverHint>
            </div>
          </div>
        </Card>
      </article>
    </>
  );
}

function FloorCard(props: { section: FloorSectionView; props: RouteSummaryViewProps; total: number }) {
  const { section } = props;
  const outer = props.props;
  const hasStart = section.entries.some((entry) => entry.kind === 'start');
  const label = hasStart ? (section.stopCount > 0 ? `Start · ${String(section.stopCount)} ${section.stopCount === 1 ? 'stop' : 'stops'}` : 'Start') : `${String(section.stopCount)} ${section.stopCount === 1 ? 'stop' : 'stops'}`;
  return (
    <section className={styles.floor} data-floor={section.floorId} aria-label={section.floorName}>
      <div className={styles.floorHead} data-reveal>
        <b>{section.floorName}</b>
        <span>{label}</span>
      </div>
      <div className={styles.floorBody}>
        {section.entries.map((entry) =>
          entry.kind === 'start' ? (
            <div key="start" className={styles.start} data-reveal>
              <Card variant="accent">
                <div className={styles.stopRow}>
                  <Icon icon={LocateFixed} />
                  <div className={styles.stopBody}>
                    <b>Start</b>
                    <p className="body-sm">{outer.startLabel}</p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={outer.onChangeStart}>
                    Change
                  </Button>
                </div>
              </Card>
            </div>
          ) : (
            <StopCard
              key={entry.stop.storeId}
              stop={entry.stop}
              total={props.total}
              group={outer.groups[entry.stop.storeId]}
              items={outer.itemNames[entry.stop.storeId] ?? []}
              canRemove={outer.remainingCount > 1}
              onMove={(direction) => { outer.onMove(entry.stop.storeId, direction); }}
              onRemove={() => { outer.onRemove(entry.stop.storeId); }}
              onSwitch={() => { outer.onSwitchStore(entry.stop.storeId); }}
            />
          ),
        )}
      </div>
    </section>
  );
}

function Timeline(props: RouteSummaryViewProps & { view: RouteViewModel }) {
  const { view } = props;
  const track = useRef<HTMLDivElement>(null);
  useRevealOnScroll(track, view);
  return (
    <>
    <StopToolLegend />
    <div className={styles.track} ref={track}>
      {view.sections.map((section, index) => {
        const empty = section.entries.length === 0;
        return (
          <div key={`${section.floorId}-${String(index)}`} className={styles.sectionWrap}>
            {section.arrival !== undefined ? <Connector connector={section.arrival} /> : null}
            {empty ? null : <FloorCard section={section} props={props} total={view.totals.stops} />}
          </div>
        );
      })}
    </div>
    </>
  );
}

function Totals({ view }: { view: RouteViewModel }) {
  return (
    <div className={styles.totals}>
      <Tile compact label="Distance" value={`${String(view.totals.distanceM)} m`} />
      <Tile compact label="Time" value={`${String(view.totals.minutes)} min`} variant="accent" />
      <Tile compact label="Floors" value={view.totals.floors} />
      <Tile compact label="Stops" value={view.totals.stops} />
    </div>
  );
}

/** Screen 8 without state of its own, so every state can be rendered and tested. */
export function RouteSummaryView(props: RouteSummaryViewProps): ReactNode {
  const { outcome } = props;
  const ok = outcome?.ok === true ? outcome : undefined;
  const failure = outcome?.ok === false ? outcome.error : undefined;
  const canStart = ok !== undefined && !props.recalculating;
  const totalsText = ok === undefined ? '' : `${String(ok.view.totals.distanceM)} m · ${String(ok.view.totals.minutes)} min · ${String(ok.view.totals.stops)} ${ok.view.totals.stops === 1 ? 'stop' : 'stops'}`;

  return (
    <>
      <div className={styles.head}>
        <Eyebrow>Route summary</Eyebrow>
        <h1 className="h1" tabIndex={-1}>
          Your shopping route
        </h1>
        <p className="lede">Bix grouped your stops by floor and ordered them to keep walking short. Change anything and the route is recalculated.</p>
      </div>

      {props.status === 'loading' ? (
        <div className={styles.working} aria-live="polite">
          <Loader label="Loading the mall map" />
          <span>Bix is opening the mall map…</span>
        </div>
      ) : null}
      {props.status === 'error' ? (
        <>
          <Notice variant="error" icon={<Icon icon={TriangleAlert} />} title="The mall map did not load">
            Your list and choices are safe. Try again, or go back.
          </Notice>
          <div className={styles.row}>
            <Button variant="primary" leadingIcon={<Icon icon={RefreshCw} />} onClick={props.onRetry}>
              Try again
            </Button>
            <Button variant="ghost" leadingIcon={<Icon icon={ArrowLeft} />} onClick={props.onBack}>
              Back
            </Button>
          </div>
        </>
      ) : null}

      {props.status === 'ready' && outcome !== undefined ? (
        <>
          <p className={styles.srOnly} role="status" aria-live="polite">
            {props.recalculating ? 'Recalculating your route' : ok !== undefined ? `Route ready: ${totalsText}` : ''}
          </p>
          {props.recalculating ? (
            <div className={styles.working}>
              <Loader label="Recalculating" />
              <span aria-hidden="true">Recalculating your route…</span>
            </div>
          ) : null}
          {failure !== undefined ? (
            <Notice variant="error" icon={<Icon icon={TriangleAlert} />} title="A valid route can't be generated">
              {failure.message}
            </Notice>
          ) : null}
          {props.unroutedNames.length > 0 ? (
            <Notice variant="warning" icon={<Icon icon={TriangleAlert} />} title="Left out of the route">
              {props.unroutedNames.join(', ')} {props.unroutedNames.length === 1 ? 'is' : 'are'} not on the demo mall map, so no route goes there.
            </Notice>
          ) : null}

          <div className={styles.byFloor}>
            <section className={styles.floors} aria-label="Stops grouped by floor">
              {ok !== undefined ? (
                <Timeline {...props} view={ok.view} />
              ) : (
                <Card>
                  <h2 className="title">Stores on your trip</h2>
                  <ul className={styles.tripList}>
                    {props.tripStops.map((stop) => (
                      <li key={stop.storeId} data-store-id={stop.storeId}>
                        <span>
                          <b>{stop.storeName}</b>
                          <span className="body-sm"> · {stop.floorName} · {stop.itemNames.join(', ')}</span>
                        </span>
                        <Button variant="ghost" size="sm" iconOnly aria-label={`Remove ${stop.storeName}`} blocked={props.remainingCount <= 1} onClick={() => { props.onRemove(stop.storeId); }}>
                          <Icon icon={Trash2} />
                        </Button>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
              {props.remainingCount <= 1 ? <p className="body-sm">A trip needs at least one store, so the last one cannot be removed.</p> : null}
              <div className={styles.row}>
                {props.manual ? (
                  <Button size="sm" onClick={props.onBestOrder}>
                    Best order
                  </Button>
                ) : null}
                {props.manual ? <Badge>Your order</Badge> : null}
              </div>
            </section>

            <aside className={styles.summary} aria-label="Route summary">
              <Card>
                <h2 className="title">Trip summary</h2>
                {ok !== undefined ? <Totals view={ok.view} /> : null}
                <RadioGroup
                  legend="Moving between floors"
                  name="preference"
                  layout="row"
                  options={PREFERENCE_OPTIONS}
                  value={props.preference}
                  onChange={(value) => {
                    const match = PREFERENCE_OPTIONS.find((option) => option.value === value);
                    if (match !== undefined) props.onPreference(match.value);
                  }}
                />
                <p className="body-sm">Fire stairs are never used for routes. Distances and times come from the route data.</p>
                {props.map === null ? null : (
                  <NightScope className={styles.mini}>
                    <div className={styles.miniBox}>{props.map}</div>
                  </NightScope>
                )}
                <div className={styles.deskOnly}>
                  <Button variant="primary" size="lg" block blocked={!canStart} leadingIcon={<Icon icon={Navigation} />} onClick={props.onStart}>
                    Start navigation
                  </Button>
                  <Button variant="ghost" block leadingIcon={<Icon icon={ArrowLeft} />} onClick={props.onBack}>
                    Back
                  </Button>
                </div>
              </Card>
            </aside>
          </div>
        </>
      ) : null}

      <div className={styles.mobileBar}>
        <span className="body-sm">
          <b className={styles.barTotals}>{totalsText}</b>
        </span>
        <Button variant="primary" blocked={!canStart} leadingIcon={<Icon icon={Navigation} />} onClick={props.onStart}>
          Start
        </Button>
      </div>
    </>
  );
}
