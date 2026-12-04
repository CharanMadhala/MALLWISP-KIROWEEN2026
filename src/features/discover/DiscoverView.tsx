import type { ReactNode } from 'react';
import type { ProductMatch, SortKey } from '../../domain/discovery';
import { formatRupees } from '../../domain/discovery';
import { isStoreItem, isVisitItem, UNKNOWN_CATEGORY, UNSUPPORTED_CATEGORY } from '../../domain/shopping/types';
import type { ShoppingItem } from '../../domain/shopping/types';
import { Badge } from '../../ui/Badge/Badge';
import { BixSprite } from '../../ui/BixSprite/BixSprite';
import { Button } from '../../ui/Button/Button';
import { Card } from '../../ui/Card/Card';
import { Icon } from '../../ui/Icon/Icon';
import { ArrowLeft, ArrowRight, Check, GitCompare, Info, MapPin, Pencil, RefreshCw, TriangleAlert } from '../../ui/icons';
import { Eyebrow } from '../../ui/layout/Eyebrow';
import { Loader } from '../../ui/Loader/Loader';
import { Notice } from '../../ui/Notice/Notice';
import { RadioGroup } from '../../ui/RadioGroup/RadioGroup';
import { Sheet } from '../../ui/Sheet/Sheet';
import { Tabs } from '../../ui/Tabs/Tabs';
import { brandsLabel } from '../list-review/format';
import { CompareView } from './CompareView';
import { categoryTitle, iconFor } from './format';
import { MAX_COMPARE } from './discovery-state';
import { ProductTile } from './ProductTile';
import type { ProductPhotos } from './product-photos';
import styles from './DiscoverScreen.module.css';

export interface DiscoverViewProps {
  status: 'loading' | 'error' | 'ready';
  items: readonly ShoppingItem[];
  selectedItemId: string | undefined;
  sort: SortKey;
  /** All matches for the selected item, already ordered. */
  matches: readonly ProductMatch[];
  /** Number of matches per item id, for the tab hints. */
  matchCounts: Readonly<Record<string, number>>;
  visibleCount: number;
  compare: readonly string[];
  compareOpen: boolean;
  /** Chosen product ids by item id (S12: several per item). */
  chosen: Readonly<Record<string, readonly string[]>>;
  skipped: readonly string[];
  /** Names of other items chosen from a store, by store id (for the "Same store as" note). */
  sharedByStore: Readonly<Record<string, readonly string[]>>;
  stopCount: number;
  unroutedNames: readonly string[];
  phone: boolean;
  /** Opened from Screen 8's Switch store (S11): one item only, and the main action returns to the route. */
  returnMode?: boolean;
  /** Approved product photos by product id (S11); missing ones show the placeholder. */
  photos?: ProductPhotos;
  /** S12: floor name of the selected visit-only item's store. */
  visitFloor?: string | undefined;
  /** Spoken to assistive technology after an action. */
  announcement: string;
  staleChoiceRemoved: boolean;
  onSelectItem: (itemId: string) => void;
  onSort: (sort: SortKey) => void;
  onToggleCompare: (productId: string) => void;
  onOpenCompare: () => void;
  onCloseCompare: () => void;
  onChoose: (itemId: string, productId: string) => void;
  onShowMore: () => void;
  onSkip: (itemId: string) => void;
  onEditList: () => void;
  onBack: () => void;
  onContinue: () => void;
  onRetry: () => void;
}

const SORT_OPTIONS = [
  { value: 'best', label: 'Best match' },
  { value: 'price', label: 'Price' },
  { value: 'brand', label: 'Brand' },
];

const PANEL_ID = 'discover-panel';
const TAB_PREFIX = 'disc';

function requirementLine(item: ShoppingItem): string {
  const named = item.category === UNKNOWN_CATEGORY || item.category === UNSUPPORTED_CATEGORY || isStoreItem(item) || isVisitItem(item);
  const parts: string[] = [named ? item.name : categoryTitle(item.category)];
  const brands = brandsLabel(item.brands);
  if (brands !== '') parts.push(brands);
  if (item.budgetRupees !== undefined) parts.push(`up to ${formatRupees(item.budgetRupees)}`);
  if (item.useCase !== undefined && item.useCase !== '') parts.push(item.useCase);
  return parts.join(' · ');
}

/** Screen 4 without state of its own, so every state can be rendered and tested. */
export function DiscoverView(props: DiscoverViewProps): ReactNode {
  const { items, status, chosen, phone } = props;
  const item = items.find((candidate) => candidate.id === props.selectedItemId) ?? items[0];
  // S12: a visit-only item has a fixed stop, so it always counts as chosen.
  const isChosenItem = (candidate: ShoppingItem) => isVisitItem(candidate) || (chosen[candidate.id]?.length ?? 0) > 0;
  const chosenCount = items.filter(isChosenItem).length;
  const hasChoice = chosenCount > 0;
  const comparing = props.matches.filter((match) => props.compare.includes(match.product.id));
  const canCompare = props.compare.length >= 2;
  const shown = props.matches.slice(0, props.visibleCount);
  const noExact = props.matches.length > 0 && !props.matches.some((match) => match.badge === 'exact');
  const skipped = item !== undefined && props.skipped.includes(item.id);

  const tabs = items.map((entry) => {
    const Glyph = iconFor(entry.category);
    const isChosen = isChosenItem(entry);
    const none = !isVisitItem(entry) && (props.matchCounts[entry.id] ?? 0) === 0;
    // S12: once something is chosen, items still without a store get a small yellow mark (and say so to screen readers).
    const pending = hasChoice && !isChosen && !none && !props.skipped.includes(entry.id);
    const hint = isChosen ? 'chosen' : none ? 'no match' : pending ? 'no store yet' : '';
    return {
      id: entry.id,
      ariaLabel: hint === '' ? entry.name : `${entry.name}, ${hint}`,
      label: (
        <>
          <Icon icon={isChosen ? Check : Glyph} />
          {entry.name}
          {none && !isChosen ? <span className={styles.tabHint}>no match</span> : null}
          {pending ? <span className={styles.pendingDot} aria-hidden="true" title="No store yet" /> : null}
        </>
      ),
    };
  });

  const compareContent =
    item !== undefined && props.compareOpen && comparing.length >= 2 ? (
      <CompareView
        matches={comparing}
        itemName={item.name}
        chosenProductIds={chosen[item.id] ?? []}
        onChoose={(productId) => {
          props.onChoose(item.id, productId);
        }}
        onClose={props.onCloseCompare}
      />
    ) : null;

  return (
    <>
      <div className={styles.head}>
        <Eyebrow>Discovery</Eyebrow>
        <h1 className="h1" tabIndex={-1}>
          Matches for your list
        </h1>
        <p className="lede">
          {props.returnMode === true
            ? 'Pick another store for this item. Your start point is kept and you go straight back to your route.'
            : 'Compare options, then choose the stores you want to visit. You can choose more than one store per item; only chosen stores go on your route.'}
        </p>
      </div>

      {props.staleChoiceRemoved ? (
        <Notice variant="info" icon={<Icon icon={Info} />}>
          A saved choice is no longer in the catalogue, so it was removed.
        </Notice>
      ) : null}

      {status === 'loading' ? (
        <div className={styles.loading} aria-live="polite">
          <Loader label="Searching the demo catalogue" />
          <span>Bix is checking the demo catalogue…</span>
        </div>
      ) : null}

      {status === 'error' ? (
        <Notice variant="error" icon={<Icon icon={TriangleAlert} />} title="The demo catalogue did not load">
          Your list and choices are safe. Try again, or go back to your list.
        </Notice>
      ) : null}
      {status === 'error' ? (
        <div className={styles.errorActions}>
          <Button variant="primary" leadingIcon={<Icon icon={RefreshCw} />} onClick={props.onRetry}>
            Try again
          </Button>
          <Button variant="ghost" leadingIcon={<Icon icon={ArrowLeft} />} onClick={props.onBack}>
            Back to my list
          </Button>
        </div>
      ) : null}

      {status === 'ready' && item === undefined ? (
        <Card variant="paper">
          <div className={styles.empty}>
            <BixSprite pose="resting" size={110} />
            <h2 className="title">Your list is empty</h2>
            <p className="body-sm">Add an item to your list to see matching products.</p>
            <Button variant="primary" leadingIcon={<Icon icon={Pencil} />} onClick={props.onEditList}>
              Edit my list
            </Button>
          </div>
        </Card>
      ) : null}

      {status === 'ready' && item !== undefined ? (
        <>
          <div className={styles.controls}>
            <Tabs
              ariaLabel="Shopping items"
              items={tabs}
              selectedId={item.id}
              onChange={props.onSelectItem}
              panelIdFor={() => PANEL_ID}
              idPrefix={TAB_PREFIX}
            />
            <RadioGroup
              legend="Sort by"
              layout="row"
              name="discover-sort"
              options={SORT_OPTIONS}
              value={props.sort}
              onChange={(value) => {
                props.onSort(value as SortKey);
              }}
            />
          </div>

          <div id={PANEL_ID} role="tabpanel" aria-labelledby={`${TAB_PREFIX}-tab-${item.id}`} className={styles.panel}>
            <p className={styles.requirement}>
              <b>Looking for:</b> {requirementLine(item)}
            </p>

            {isVisitItem(item) ? (
              <Card variant="accent">
                <div className={styles.empty}>
                  <h2 className="title">Nothing to choose here</h2>
                  <p className="body-sm">
                    {item.name.replace(/^Visit: /, '')} is already a stop on your route{props.visitFloor === undefined ? '' : `, on the ${props.visitFloor}`}. Remove it from your list if you no longer want to go.
                  </p>
                </div>
              </Card>
            ) : props.matches.length === 0 ? (
              <Card variant="paper">
                <div className={styles.empty}>
                  <BixSprite pose="confused" size={110} />
                  <h2 className="title">No matching demonstration catalogue entry was found</h2>
                  <p className="body-sm">
                    There is nothing for &quot;{item.name}&quot; in the demo catalogue.
                    {skipped ? ' This item is skipped and will not be routed.' : ''}
                  </p>
                  <div className={styles.errorActions}>
                    <Button leadingIcon={<Icon icon={Pencil} />} onClick={props.onEditList}>
                      Edit my list
                    </Button>
                    <Button
                      variant="ghost"
                      blocked={skipped}
                      onClick={() => {
                        props.onSkip(item.id);
                      }}
                    >
                      {skipped ? 'Skipped' : 'Skip this item'}
                    </Button>
                  </div>
                </div>
              </Card>
            ) : (
              <>
                {noExact ? (
                  <Notice variant="warning" icon={<Icon icon={Info} />} title={`No exact match for "${item.name}"`}>
                    These are the closest options. Each card says what differs.
                  </Notice>
                ) : null}

                {!phone ? compareContent : null}

                <div className={styles.grid} role="list" aria-label={`Products for ${item.name}`}>
                  {shown.map((match) => (
                    <div role="listitem" key={match.product.id}>
                      <ProductTile
                        match={match}
                        itemName={item.name}
                        chosen={chosen[item.id]?.includes(match.product.id) ?? false}
                        comparing={props.compare.includes(match.product.id)}
                        sameStoreAs={props.sharedByStore[match.product.storeId] ?? []}
                        photo={props.photos?.[match.product.id]}
                        onToggleCompare={() => {
                          props.onToggleCompare(match.product.id);
                        }}
                        onChoose={() => {
                          props.onChoose(item.id, match.product.id);
                        }}
                      />
                    </div>
                  ))}
                </div>

                {props.matches.length > shown.length ? (
                  <div className={styles.more}>
                    <Button onClick={props.onShowMore}>
                      Show more ({props.matches.length - shown.length} left)
                    </Button>
                  </div>
                ) : null}
                <p className="body-sm">All prices are demonstration prices. Availability is not live.</p>
              </>
            )}
          </div>

          {phone ? (
            <Sheet open={compareContent !== null} label="Comparison" onClose={props.onCloseCompare}>
              {compareContent}
            </Sheet>
          ) : null}
        </>
      ) : null}

      <p className={styles.srOnly} role="status" aria-live="polite">
        {props.announcement}
      </p>

      <div className={styles.actionbar}>
        <div className={styles.counts}>
          <Badge variant="accent">
            <Icon icon={GitCompare} />
            {props.compare.length} to compare
          </Badge>
          <Badge>
            <Icon icon={MapPin} />
            {chosenCount} of {items.length} chosen
            {props.stopCount > 0 ? ` · ${String(props.stopCount)} ${props.stopCount === 1 ? 'store' : 'stores'}` : ''}
          </Badge>
        </div>
        <div className={styles.btns}>
          {props.returnMode === true ? null : (
            <Button
              variant="ghost"
              className={styles.iconish}
              aria-label="Back"
              leadingIcon={<Icon icon={ArrowLeft} />}
              onClick={props.onBack}
            >
              <span className={styles.lbl}>Back</span>
            </Button>
          )}
          <Button
            className={styles.iconish}
            aria-label={canCompare ? 'Compare' : `Compare (pick 2 to ${String(MAX_COMPARE)} products first)`}
            blocked={!canCompare}
            leadingIcon={<Icon icon={GitCompare} />}
            onClick={props.onOpenCompare}
          >
            <span className={styles.lbl}>Compare</span>
          </Button>
          {props.returnMode === true ? (
            <Button variant="primary" blocked={!hasChoice || status !== 'ready'} leadingIcon={<Icon icon={ArrowLeft} />} onClick={props.onContinue}>
              Back to route
            </Button>
          ) : (
            <Button
              variant="primary"
              blocked={!hasChoice || status !== 'ready'}
              trailingIcon={<Icon icon={ArrowRight} />}
              onClick={props.onContinue}
            >
              <span>Continue<span className={styles.lbl}> to start point</span></span>
            </Button>
          )}
        </div>
        <p className={styles.note} role="status">
          {!hasChoice
            ? 'Choose at least one store to continue'
            : props.unroutedNames.length > 0
              ? `These items will not be routed: ${props.unroutedNames.join(', ')}`
              : 'All your items have a chosen store'}
        </p>
      </div>
    </>
  );
}
