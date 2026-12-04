import { lazy } from 'react';
import type { ReactNode } from 'react';

import { Badge } from '../../ui/Badge/Badge';
import { BixSprite } from '../../ui/BixSprite/BixSprite';
import { Bubble } from '../../ui/Bubble/Bubble';
import { Button } from '../../ui/Button/Button';
import { Card } from '../../ui/Card/Card';
import { Checkbox } from '../../ui/Checkbox/Checkbox';
import { Icon } from '../../ui/Icon/Icon';
import { ArrowLeftRight, ArrowRight, Check, Coffee, Flag, Pause, RefreshCw, TriangleAlert } from '../../ui/icons';
import { Eyebrow } from '../../ui/layout/Eyebrow';
import { LazyScene } from '../../ui/motion/LazyScene';
import { Loader } from '../../ui/Loader/Loader';
import { Notice } from '../../ui/Notice/Notice';
import { StoreSticker } from '../../ui/StoreSticker/StoreSticker';
import styles from './StoreScreen.module.css';

const Celebration = lazy(() => import('../completion/Celebration'));

export interface StoreItemRow {
  itemId: string;
  name: string;
  /** Product and demo price, for example "Nike Revolution 7 · ₹3,695 demo price". */
  detail: string;
  bought: boolean;
  /** S12: the store where this item was already bought, when that is another store. The row cannot be ticked here. */
  boughtElsewhere?: string;
  /** S12: a visit-only stop: the tick reads "Visited" instead of "Bought". */
  visit?: boolean;
}

export interface StoreViewProps {
  status: 'loading' | 'error' | 'ready';
  storeName: string;
  /** For example "First Floor · stop 1 of 3". */
  where: string;
  storeId: string;
  group: string | undefined;
  items: readonly StoreItemRow[];
  /** "Store visit complete" has been pressed. */
  done: boolean;
  /** No stop is left after this one, so the next action finishes the journey. */
  last: boolean;
  /** Another stop remains that could be visited in a different order. */
  canChooseOther: boolean;
  message: string | undefined;
  /** An item was just marked bought: small sparkles around Bix for a moment. */
  celebrating?: boolean;
  onToggleItem: (itemId: string, bought: boolean) => void;
  onDone: () => void;
  onNext: () => void;
  onChooseOther: () => void;
  onAddStop: () => void;
  onPause: () => void;
  onRetry: () => void;
}

/** Screen 11: arrival at a store with its checklist. Reaching the store never ticks anything. */
export function StoreView(props: StoreViewProps): ReactNode {
  const anyBought = props.items.some((row) => row.bought);
  const happy = anyBought || props.done;
  return (
    <>
      <Eyebrow>Store arrival</Eyebrow>
      {props.status === 'loading' ? (
        <div className={styles.working} aria-live="polite">
          <Loader label="Loading your store list" />
          <span>Bix is opening the mall map…</span>
        </div>
      ) : null}
      {props.status === 'error' ? (
        <>
          <h1 className="h1" tabIndex={-1}>
            Store arrival
          </h1>
          <Notice variant="error" icon={<Icon icon={TriangleAlert} />} title="The store list did not load">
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
        <div className={styles.arrive}>
          <div className={styles.col}>
            <Card variant="accent">
              <div className={styles.head}>
                <StoreSticker storeId={props.storeId} name={props.storeName} group={props.group} size="lg" />
                <div className={styles.headText}>
                  <span data-testid="arrived-badge">
                    <Badge variant="ok">
                      <Icon icon={Flag} />
                      You've arrived
                    </Badge>
                  </span>
                  <h1 className="h1" tabIndex={-1}>
                    {props.storeName}
                  </h1>
                  <p className="body-sm">{props.where}</p>
                </div>
              </div>
            </Card>

            <Card>
              <h2 className="title">Your list for this store</h2>
              {props.items.length === 0 ? (
                <p className="body-sm">Nothing on your list comes from this store. It was added as an extra stop.</p>
              ) : (
                <ul className={styles.items} aria-label="Items to buy here">
                  {props.items.map((row) => (
                    <li key={row.itemId}>
                      <Checkbox
                        label={row.visit === true ? `Visited: ${row.name.replace(/^Visit: /, '')}` : row.name}
                        checked={row.bought}
                        disabled={row.boughtElsewhere !== undefined}
                        aria-describedby={`detail-${row.itemId}`}
                        onChange={(event) => {
                          props.onToggleItem(row.itemId, event.target.checked);
                        }}
                      />
                      <span id={`detail-${row.itemId}`} className={styles.detail}>
                        {row.boughtElsewhere !== undefined ? `Already bought at ${row.boughtElsewhere}, skip it` : row.detail}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="body-sm">Reaching a store doesn't mark anything as bought. Tick items only when you've bought them.</p>
              {props.done ? (
                <div data-testid="store-complete">
                  <Notice variant="success" icon={<Icon icon={Check} />} title="Store visit complete">
                    Nice one! Ready for the next stop?
                  </Notice>
                </div>
              ) : (
                <div>
                  <Button leadingIcon={<Icon icon={Check} />} onClick={props.onDone}>
                    Store visit complete
                  </Button>
                </div>
              )}
              <p className="body-sm">Demo prices. Availability is not live.</p>
            </Card>
          </div>

          <aside className={styles.col} aria-label="What next">
            <div className={styles.bixRow}>
              <span className={styles.bixWrap}>
                <BixSprite pose={happy ? 'celebrating' : 'friendly-wave'} size={110} decorative />
                {props.celebrating === true ? (
                  <LazyScene fallback={null}>
                    <Celebration size="sm" />
                  </LazyScene>
                ) : null}
              </span>
              <Bubble>{happy ? 'Got it! Your list is up to date.' : 'Here we are! Take your time.'}</Bubble>
            </div>
            <Card variant="paper">
              <h2 className="title">What next?</h2>
              {props.message !== undefined ? (
                <Notice variant="warning" icon={<Icon icon={TriangleAlert} />}>
                  {props.message}
                </Notice>
              ) : null}
              <Button
                variant="primary"
                block
                trailingIcon={<Icon icon={props.last ? Flag : ArrowRight} />}
                onClick={props.onNext}
              >
                {props.last ? 'Finish journey' : 'Next destination'}
              </Button>
              {props.canChooseOther ? (
                <Button block leadingIcon={<Icon icon={ArrowLeftRight} />} onClick={props.onChooseOther}>
                  Choose another store
                </Button>
              ) : null}
              <Button block leadingIcon={<Icon icon={Coffee} />} onClick={props.onAddStop}>
                Add a facility stop
              </Button>
              <Button variant="ghost" block leadingIcon={<Icon icon={Pause} />} onClick={props.onPause}>
                Pause journey
              </Button>
            </Card>
          </aside>
        </div>
      ) : null}
    </>
  );
}
