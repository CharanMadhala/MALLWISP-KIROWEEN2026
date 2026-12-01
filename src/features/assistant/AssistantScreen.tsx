import { useEffect, useState, useSyncExternalStore } from 'react';
import { useNavigate } from 'react-router';
import { navigateWithoutPause } from '../../app/navigation-state';
import { sessionStore, useSession } from '../../app/session-store';
import { parseBudget } from '../../domain/shopping/normalise';
import { MAX_ITEMS, MAX_NAME_LENGTH, UNKNOWN_CATEGORY, nextItemId } from '../../domain/shopping/types';
import type { ShoppingItem } from '../../domain/shopping/types';
import { createAssistantController } from './assistant-controller';
import { AssistantView } from './AssistantView';
import { createBrowserAssistantService } from './http-service';
import type { ManualAddResult } from './ManualEntry';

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

  function addManual(name: string, budgetText: string): ManualAddResult {
    const trimmed = name.trim();
    if (trimmed === '') return { ok: false, nameError: 'Enter an item name' };
    if (trimmed.length > MAX_NAME_LENGTH) return { ok: false, nameError: 'Use a shorter name' };
    const budget = parseBudget(budgetText);
    if (!budget.ok) return { ok: false, budgetError: 'Enter a number, like 4,000' };
    const session = sessionStore.getState();
    const item: ShoppingItem = {
      id: nextItemId(session.shoppingList),
      name: trimmed,
      category: UNKNOWN_CATEGORY,
      brands: [],
      ...(budget.value !== undefined ? { budgetRupees: budget.value } : {}),
      attributes: {},
      flagged: false,
      source: 'manual',
    };
    if (!session.addItem(item)) {
      return { ok: false, formError: `Your list can have up to ${String(MAX_ITEMS)} items. Remove one on the next screen first.` };
    }
    return { ok: true };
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
    />
  );
}
