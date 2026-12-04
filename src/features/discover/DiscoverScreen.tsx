import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { navigateWithoutPause } from '../../app/navigation-state';
import { sessionStore, useSession } from '../../app/session-store';
import { matchesForItem, stopsFromChoices } from '../../domain/discovery';
import type { Catalogue, SortKey } from '../../domain/discovery';
import { isVisitItem } from '../../domain/shopping/types';
import { ConfirmDialog } from '../../ui/ConfirmDialog/ConfirmDialog';
import { useIsPhone } from '../../ui/useIsPhone';
import { loadCatalogue } from './catalogue';
import {
  closeCompare,
  initialState,
  openCompare,
  selectItem,
  setSort,
  showMore,
  skipItem,
  toggleCompare,
  visibleCount,
  MAX_COMPARE,
} from './discovery-state';
import type { DiscoveryState } from './discovery-state';
import { DiscoverView } from './DiscoverView';
import { useProductPhotos } from './product-photos';
import { useBixCue } from '../bix/bix-cue-store';
import { emptyCue } from '../bix/screen-cues';

/** The item Screen 8 asked to switch the store for, if it is still on the list. */
function preselectedItem(state: unknown, items: readonly { id: string }[]): string | undefined {
  if (typeof state !== 'object' || state === null || !('itemId' in state)) return undefined;
  const id = state.itemId;
  return typeof id === 'string' && items.some((item) => item.id === id) ? id : undefined;
}

/** True when Screen 8's Switch store opened Discovery and expects to go straight back (S11). */
function isReturnToRoute(state: unknown): boolean {
  return typeof state === 'object' && state !== null && 'returnTo' in state && state.returnTo === 'route';
}

/** Screen 4: connects the session list and choices to the view. Only chosen products reach routing. */
export function DiscoverScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const items = useSession((state) => state.shoppingList);
  const chosen = useSession((state) => state.chosenProducts);
  const phone = useIsPhone();
  const photos = useProductPhotos();
  const [catalogue, setCatalogue] = useState<Catalogue | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<DiscoveryState>(() => initialState(preselectedItem(location.state, items) ?? items[0]?.id));
  const switchItemId = isReturnToRoute(location.state) ? preselectedItem(location.state, items) : undefined;
  const returnMode = switchItemId !== undefined;
  const shownItems = useMemo(() => (switchItemId === undefined ? items : items.filter((entry) => entry.id === switchItemId)), [items, switchItemId]);
  const [announcement, setAnnouncement] = useState('');
  const [staleChoiceRemoved, setStaleChoiceRemoved] = useState(false);

  useEffect(() => {
    let current = true;
    loadCatalogue().then(
      (loaded) => {
        if (!current) return;
        const known = new Set(loaded.products.map((product) => product.id));
        const count = () => Object.values(sessionStore.getState().chosenProducts).reduce((n, ids) => n + ids.length, 0);
        const before = count();
        sessionStore.getState().pruneChoices(known);
        if (count() < before) setStaleChoiceRemoved(true);
        setCatalogue(loaded);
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

  const status = catalogue !== undefined ? 'ready' : failed ? 'error' : 'loading';
  const item = items.find((candidate) => candidate.id === state.selectedItemId) ?? items[0];

  const matchCounts = useMemo(() => {
    if (catalogue === undefined) return {};
    return Object.fromEntries(items.map((entry) => [entry.id, matchesForItem(entry, catalogue, 'best').length]));
  }, [items, catalogue]);

  const matches = useMemo(
    () => (catalogue === undefined || item === undefined ? [] : matchesForItem(item, catalogue, state.sort)),
    [catalogue, item, state.sort],
  );

  const visitStore = item !== undefined && isVisitItem(item) ? catalogue?.stores.get(item.storeId) : undefined;
  const visitFloor = visitStore === undefined ? undefined : (catalogue?.floors?.get(visitStore.floor)?.name ?? visitStore.floor);

  useBixCue(
    emptyCue(items.length === 0, status === 'ready' && item !== undefined && !isVisitItem(item) && matches.length === 0 ? 'no-match' : undefined),
  );

  const { stops, unrouted } = useMemo(
    () => (catalogue === undefined ? { stops: [], unrouted: [] } : stopsFromChoices(items, chosen, catalogue)),
    [items, chosen, catalogue],
  );

  const sharedByStore = useMemo(() => {
    const shared: Record<string, string[]> = {};
    for (const stop of stops) {
      const names = stop.itemIds
        .filter((id) => id !== item?.id)
        .map((id) => items.find((entry) => entry.id === id)?.name)
        .filter((name): name is string => name !== undefined);
      if (names.length > 0) shared[stop.storeId] = names;
    }
    return shared;
  }, [stops, items, item?.id]);

  function update(next: DiscoveryState, message = '') {
    setState(next);
    setAnnouncement(message);
  }

  function choose(itemId: string, productId: string) {
    const product = catalogue?.products.find((candidate) => candidate.id === productId);
    if (sessionStore.getState().chosenProducts[itemId]?.includes(productId) === true) {
      sessionStore.getState().clearChoice(itemId, productId);
      setAnnouncement('Choice removed');
      return;
    }
    // Switch store (S11) replaces the item's store; otherwise a choice is added to the others (S12).
    sessionStore.getState().chooseProduct(itemId, productId, { replace: returnMode });
    setAnnouncement(product === undefined ? 'Chosen' : `Chosen: ${product.name}`);
  }

  function toggle(productId: string) {
    const result = toggleCompare(state, productId);
    update(
      result.state,
      result.refused ? `You can compare up to ${String(MAX_COMPARE)} products. Remove one first.` : '',
    );
  }

  /** S12: names of items with no chosen store, while the "continue anyway" warning is open. */
  const [missing, setMissing] = useState<{ id: string; name: string }[] | undefined>(undefined);

  function continueToStart() {
    // Items the shopper skipped on purpose are not asked about again.
    const pending = unrouted.filter((entry) => !state.skipped.includes(entry.id));
    if (!returnMode && pending.length > 0 && stops.length > 0) {
      setMissing(pending.map((entry) => ({ id: entry.id, name: entry.name })));
      return;
    }
    proceed();
  }

  function proceed() {
    if (returnMode) {
      // Back to route: the start is kept, so the start point and planning screens are skipped.
      const back = sessionStore.getState().returnToRoute();
      if (back) navigateWithoutPause(() => void navigate('/route'));
      else if (sessionStore.getState().completedSteps.includes('discover')) navigateWithoutPause(() => void navigate('/start'));
      return;
    }
    if (!sessionStore.getState().continueFromDiscovery()) return;
    navigateWithoutPause(() => void navigate('/start'));
  }

  return (
    <>
    <DiscoverView
      status={status}
      items={shownItems}
      returnMode={returnMode}
      photos={photos}
      selectedItemId={item?.id}
      sort={state.sort}
      matches={matches}
      matchCounts={matchCounts}
      visibleCount={item === undefined ? 0 : visibleCount(state, item.id)}
      compare={state.compare}
      compareOpen={state.compareOpen}
      chosen={chosen}
      skipped={state.skipped}
      sharedByStore={sharedByStore}
      stopCount={stops.length}
      unroutedNames={unrouted.map((entry) => entry.name)}
      phone={phone}
      visitFloor={visitFloor}
      announcement={announcement}
      staleChoiceRemoved={staleChoiceRemoved}
      onSelectItem={(id) => {
        update(selectItem(state, id));
      }}
      onSort={(sort: SortKey) => {
        update(setSort(state, sort));
      }}
      onToggleCompare={toggle}
      onOpenCompare={() => {
        update(openCompare(state));
      }}
      onCloseCompare={() => {
        update(closeCompare(state));
      }}
      onChoose={choose}
      onShowMore={() => {
        if (item !== undefined) update(showMore(state, item.id));
      }}
      onSkip={(id) => {
        update(skipItem(state, id), 'Item skipped. It will not be routed.');
      }}
      onEditList={() => {
        void navigate('/list');
      }}
      onBack={() => {
        void navigate('/list');
      }}
      onContinue={continueToStart}
      onRetry={() => {
        setFailed(false);
        setAttempt((count) => count + 1);
      }}
    />
    <ConfirmDialog
      open={missing !== undefined}
      title={missing?.length === 1 ? 'One item has no store' : 'Some items have no store'}
      message={`You haven't selected any store or product for ${(missing ?? []).map((m) => m.name).join(', ')}. Are you sure you want to continue? ${missing?.length === 1 ? 'This item is' : 'These items are'} left out of your route.`}
      extraLabel={missing?.[0] === undefined ? undefined : `Choose for ${missing[0].name}`}
      onExtra={() => {
        // S12: go to the first item without a store, so the shopper can pick one there.
        const first = missing?.[0];
        setMissing(undefined);
        if (first !== undefined) update(selectItem(state, first.id), `Choose a store for ${first.name}`);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      confirmLabel="Yes, continue"
      cancelLabel="Cancel"
      onConfirm={() => {
        setMissing(undefined);
        proceed();
      }}
      onCancel={() => {
        setMissing(undefined);
      }}
    />
    </>
  );
}