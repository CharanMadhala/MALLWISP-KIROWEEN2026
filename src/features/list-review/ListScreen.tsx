import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { navigateWithoutPause } from '../../app/navigation-state';
import { sessionStore, useSession } from '../../app/session-store';
import { MAX_ITEMS, UNKNOWN_CATEGORY, isUnmatched, nextItemId } from '../../domain/shopping/types';
import type { ShoppingItem } from '../../domain/shopping/types';
import { useIsPhone } from '../../ui/useIsPhone';
import { useBixCue } from '../bix/bix-cue-store';
import { emptyCue } from '../bix/screen-cues';
import type { ListNavigationState } from '../assistant/AssistantScreen';
import type { ItemPatch } from './ItemEditor';
import { ListView } from './ListView';

function readFallback(state: unknown): boolean {
  return typeof state === 'object' && state !== null && (state as ListNavigationState).fallback === true;
}

/** Screen 3: connects the session list to the view. Nothing reaches discovery before Confirm. */
export function ListScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const items = useSession((state) => state.shoppingList);
  useBixCue(emptyCue(items.length === 0));
  const phone = useIsPhone();
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [invalid, setInvalid] = useState(false);

  function select(id: string) {
    setSelectedId(id);
    setInvalid(false);
    setSheetOpen(true);
  }

  function closeSheet() {
    setSheetOpen(false);
    setInvalid(false);
  }

  function change(id: string, patch: ItemPatch) {
    const item = sessionStore.getState().shoppingList.find((candidate) => candidate.id === id);
    // Editing an item means the shopper has checked it, except a note that has no catalogue match.
    const checked = item !== undefined && !isUnmatched(item) ? { flagged: false } : {};
    sessionStore.getState().updateItem(id, { ...patch, ...checked });
  }

  function remove(id: string) {
    sessionStore.getState().removeItem(id);
    setSelectedId(undefined);
    setInvalid(false);
    setSheetOpen(false);
  }

  function add() {
    const session = sessionStore.getState();
    if (session.shoppingList.length >= MAX_ITEMS) return;
    const item: ShoppingItem = {
      id: nextItemId(session.shoppingList),
      name: 'New item',
      category: UNKNOWN_CATEGORY,
      brands: [],
      attributes: {},
      flagged: false,
      source: 'manual',
    };
    session.addItem(item);
    setSelectedId(item.id);
    setInvalid(false);
    setSheetOpen(true);
  }

  function confirm() {
    if (invalid || !sessionStore.getState().confirmList()) return;
    navigateWithoutPause(() => void navigate('/discover'));
  }

  return (
    <ListView
      items={items}
      selectedId={selectedId}
      invalid={invalid}
      phone={phone}
      sheetOpen={sheetOpen}
      usedFallback={readFallback(location.state)}
      onSelect={select}
      onChange={change}
      onRemove={remove}
      onValidityChange={(valid) => {
        setInvalid(!valid);
      }}
      onAdd={add}
      onCloseSheet={closeSheet}
      onBack={() => {
        void navigate('/assistant');
      }}
      onConfirm={confirm}
    />
  );
}
