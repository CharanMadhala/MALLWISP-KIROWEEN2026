import type { ReactNode } from 'react';

import { Button } from '../../ui/Button/Button';
import { Card } from '../../ui/Card/Card';
import { Icon } from '../../ui/Icon/Icon';
import { Clock, DoorOpen, Footprints, Plus, RefreshCw, ShoppingBag, Store, TriangleAlert } from '../../ui/icons';
import { Eyebrow } from '../../ui/layout/Eyebrow';
import { Highlight } from '../../ui/layout/Highlight';
import { NightScope } from '../../ui/layout/NightScope';
import { Loader } from '../../ui/Loader/Loader';
import { Notice } from '../../ui/Notice/Notice';
import { StoreSticker } from '../../ui/StoreSticker/StoreSticker';
import styles from './DoneScreen.module.css';
import { CelebrateBix } from './CelebrateBix';


export interface ListRow {
  itemId: string;
  /** For example "Running shoes · Nike". */
  label: string;
  /** Floor code such as FF, or empty. */
  floor: string;
  /** The chosen store, when there is one: its sticker sits beside the text, which already names it. */
  sticker?: { storeId: string; name: string; group: string | undefined } | undefined;
}

export interface DoneStats {
  storesVisited: number;
  storesTotal: number;
  bought: number;
  distanceM: number;
  minutes: number;
}

export interface DoneViewProps {
  status: 'loading' | 'error' | 'ready';
  bought: readonly ListRow[];
  /** S12: visit-only stops the shopper ticked as visited. */
  visited?: readonly ListRow[];
  remaining: readonly ListRow[];
  stats: DoneStats;
  /** `available` offers the exit route, `continue` resumes one, `reached` says an exit was reached. */
  exit: 'available' | 'continue' | 'reached';
  message: string | undefined;
  onExit: () => void;
  onNewList: () => void;
  onRetry: () => void;
}

function Items({ rows, label, bought }: { rows: readonly ListRow[]; label: string; bought?: boolean }) {
  return (
    <ul className={`${styles.steps} ${bought === true ? styles.bought : ''}`} aria-label={label}>
      {rows.map((row) => (
        <li key={row.itemId}>
          {row.sticker !== undefined ? (
            <span className={styles.rowSticker}>
              <StoreSticker {...row.sticker} size="sm" />
            </span>
          ) : null}
          <span className={styles.rowLabel}>{row.label}</span>
          {row.floor !== '' ? <span className={styles.meta}>{row.floor}</span> : null}
        </li>
      ))}
    </ul>
  );
}

function SummaryTile(props: { label: string; icon: ReactNode; value: string; caption: string; tone: 1 | 2 | 3 | 4 }) {
  return (
    <div className={`${styles.tile} ${styles[`tone${String(props.tone)}`] ?? ''}`}>
      <div className={styles.tileFace}>
        <div className={styles.tileHead}>
          <span className={styles.tileLabel}>{props.label}</span>
          <span className={styles.tileIcon}>{props.icon}</span>
        </div>
        <span className={styles.tileValue}>{props.value}</span>
        <span className={styles.tileCaption}>{props.caption}</span>
      </div>
    </div>
  );
}

/** Screen 12: the closing summary. No state of its own. */
export function DoneView(props: DoneViewProps): ReactNode {
  const allDone = props.remaining.length === 0;
  return (
    <>
      <NightScope className={styles.hero}>
        <div className={styles.heroText}>
          <Eyebrow variant="chip">Journey complete</Eyebrow>
          <h1 className={`display ${styles.title}`} tabIndex={-1}>
            {allDone ? (
              <>
                Shopping <Highlight>done!</Highlight>
              </>
            ) : (
              <>
                Nearly <Highlight>there.</Highlight>
              </>
            )}
          </h1>
          <p className="lede">
            {allDone
              ? 'You visited every store on your route. Bix is very proud.'
              : `${String(props.remaining.length)} ${props.remaining.length === 1 ? 'item is' : 'items are'} still on your list. You can come back for ${props.remaining.length === 1 ? 'it' : 'them'} any time.`}
          </p>
        </div>
        {/* The celebrating pose is approved on light surfaces only, so it sits on a soft lilac tile inside the night panel. */}
        <div className={styles.bix}>
          <CelebrateBix />
        </div>
      </NightScope>

      {props.status === 'loading' ? (
        <div className={styles.working} aria-live="polite">
          <Loader label="Loading your summary" />
          <span>Bix is adding things up…</span>
        </div>
      ) : null}
      {props.status === 'error' ? (
        <>
          <Notice variant="error" icon={<Icon icon={TriangleAlert} />} title="The summary did not load">
            Your progress is safe. Try again.
          </Notice>
          <div>
            <Button variant="primary" leadingIcon={<Icon icon={RefreshCw} />} onClick={props.onRetry}>
              Try again
            </Button>
          </div>
        </>
      ) : null}

      {props.status === 'ready' ? (
        <section className={styles.lower}>
          <div className={styles.two}>
            <Card>
              <h2 className="title">Bought</h2>
              {props.bought.length === 0 ? <p className="body-sm">Nothing was marked as bought.</p> : <Items rows={props.bought} label="Bought items" bought />}
              {(props.visited?.length ?? 0) > 0 ? (
                <>
                  <h2 className="title">Visited</h2>
                  <Items rows={props.visited ?? []} label="Visited places" bought />
                </>
              ) : null}
            </Card>
            <Card variant="paper">
              <h2 className="title">Still on your list</h2>
              {allDone ? <p className="body-sm">Nothing left. Everything is done.</p> : <Items rows={props.remaining} label="Items still on your list" />}
              {props.message !== undefined ? (
                <Notice variant="warning" icon={<Icon icon={TriangleAlert} />}>
                  {props.message}
                </Notice>
              ) : null}
              {props.exit === 'reached' ? (
                <p className="body-sm" data-testid="exit-reached">
                  You reached an exit. Thanks for shopping with Bix.
                </p>
              ) : null}
              <div className={styles.actions}>
                {props.exit === 'reached' ? null : (
                  <Button leadingIcon={<Icon icon={DoorOpen} />} onClick={props.onExit}>
                    {props.exit === 'continue' ? 'Continue to the exit' : 'Guide me to an exit'}
                  </Button>
                )}
                <Button variant="primary" leadingIcon={<Icon icon={Plus} />} onClick={props.onNewList}>
                  Start a new list
                </Button>
              </div>
            </Card>
          </div>
          <div className={styles.stats} role="group" aria-label="Journey summary">
            <SummaryTile tone={1} label="Stores" icon={<Icon icon={Store} />} value={String(props.stats.storesVisited)} caption={`of ${String(props.stats.storesTotal)} visited`} />
            <SummaryTile tone={2} label="Bought" icon={<Icon icon={ShoppingBag} />} value={String(props.stats.bought)} caption={props.stats.bought === 1 ? 'item' : 'items'} />
            <SummaryTile tone={3} label="Walked" icon={<Icon icon={Footprints} />} value={`${String(props.stats.distanceM)} m`} caption="estimated" />
            <SummaryTile tone={4} label="Time" icon={<Icon icon={Clock} />} value={`${String(props.stats.minutes)} min`} caption="walking, estimated" />
          </div>
          <p className="body-sm">Demo prices, prototype data. Distance and time come from the planned route, not from tracking.</p>
        </section>
      ) : null}
    </>
  );
}
