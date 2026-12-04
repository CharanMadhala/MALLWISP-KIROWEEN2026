import { useEffect, useState, useSyncExternalStore } from 'react';
import { useNavigate } from 'react-router';
import { navigateWithoutPause } from '../../app/navigation-state';
import { sessionStore, useSession } from '../../app/session-store';
import { itemForStore, MAX_ITEMS, nextItemId } from '../../domain/shopping/types';
import type { ShoppingItem } from '../../domain/shopping/types';
import type { StorePick } from '../../domain/discovery';
import { createAssistantController } from './assistant-controller';
import { AssistantView } from './AssistantView';
import { createBrowserAssistantService } from './http-service';
import type { WizardResult } from '../add-item/wizard-model';

/** Navigation state read by the list screen to explain that demo answers were used. */
export interface ListNavigationState {
  fallback?: boolean;
}

/** Screen 2: connects the assistant state machine and the session to the view. */
export function AssistantScreen() {
  const navigate = useNavigate();
  const draft = useSession((state) => state.assistantDraft);
  const list = useSession((state) => state.shoppingList);
  const [manualOpen, setManualOpen] = useState(false);

  const [controller] = useState(() =>
    createAssistantController(createBrowserAssistantService(), (items, info) => {
      const session = sessionStore.getState();
      session.setShoppingList(items);
      session.completeStep('assistant');
      const state: ListNavigationState = info.usedFallback ? { fallback: true } : {};
      navigateWithoutPause(() => void navigate('/list', { state }));
    }),
  );
  useEffect(
    () => () => {
      controller.dispose();
    },
    [controller],
  );
  const snapshot = useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot);

  function addManual(result: WizardResult): string | undefined {
    const session = sessionStore.getState();
    const item: ShoppingItem = {
      id: nextItemId(session.shoppingList),
      name: result.name,
      category: result.category,
      brands: result.brands,
      ...(result.budgetRupees !== undefined ? { budgetRupees: result.budgetRupees } : {}),
      ...(result.storeId !== undefined ? { storeId: result.storeId } : {}),
      attributes: {},
      flagged: false,
      source: 'manual',
    };
    if (!session.addItem(item)) return `Your list can have up to ${String(MAX_ITEMS)} items. Remove one on the next screen first.`;
    return undefined;
  }
  /** S12: the example trip replaces the list with one item per picked store, then opens the list. No AI. */
  function useExampleTrip(picks: readonly StorePick[]) {
    const items: ShoppingItem[] = [];
    for (const pick of picks.slice(0, MAX_ITEMS)) items.push(itemForStore(nextItemId(items), pick, pick.productCount > 0));
    const session = sessionStore.getState();
    session.setShoppingList(items);
    session.completeStep('assistant');
    navigateWithoutPause(() => void navigate('/list'));
  }
  function continueManual() {
    sessionStore.getState().completeStep('assistant');
    navigateWithoutPause(() => void navigate('/list'));
  }

  return (
    <AssistantView
      snapshot={snapshot}
      draft={draft}
      manualOpen={manualOpen}
      listNames={list.map((item) => item.name)}
      onDraftChange={(text) => {
        sessionStore.getState().setDraft(text);
      }}
      onUnderstand={() => {
        void controller.understand(draft);
      }}
      onUseDemo={() => {
        controller.useDemoList();
      }}
      onAnswer={(text) => {
        void controller.answer(text);
      }}
      onSkip={() => {
        controller.skip();
      }}
      onContinue={() => {
        controller.continueToList();
      }}
      onManualOpenChange={setManualOpen}
      onManualAdd={addManual}
      onManualContinue={continueManual}
      onUseExampleTrip={useExampleTrip}
    />
  );
}
