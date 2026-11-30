import { createStore, useStore } from 'zustand';
import type { StoreApi } from 'zustand';

import { completeStep as completeJourneyStep } from './journey';
import type { CompletedSteps, JourneyStepId } from './journey';
import { clearSession, getDefaultStorage, loadSession, saveSession } from './session-persistence';
import type { StorageLike } from './session-persistence';
import { emptySession } from './session-schema';

export interface SessionState {
  completedSteps: CompletedSteps;
  selectedStoreId: string | null;
  paused: boolean;
  /** In memory only. True when stored data was discarded at start. */
  restoreNotice: boolean;
  completeStep: (step: JourneyStepId) => void;
  setSelectedStoreId: (id: string | null) => void;
  setPaused: (paused: boolean) => void;
  dismissRestoreNotice: () => void;
  reset: () => void;
}

export type SessionStore = StoreApi<SessionState>;

/** Creates a store that restores a validated session at creation and saves the persisted slice after each change. */
export function createSessionStore(storage: StorageLike): SessionStore {
  const loaded = loadSession(storage);
  const initial = loaded.status === 'restored' ? loaded.session : emptySession();

  const store = createStore<SessionState>()((set) => ({
    completedSteps: initial.completedSteps,
    selectedStoreId: initial.selectedStoreId,
    paused: initial.paused,
    restoreNotice: loaded.status === 'discarded',
    completeStep: (step) => {
      set((state) => ({ completedSteps: completeJourneyStep(state.completedSteps, step) }));
    },
    setSelectedStoreId: (id) => {
      set({ selectedStoreId: id });
    },
    setPaused: (paused) => {
      set({ paused });
    },
    dismissRestoreNotice: () => {
      set({ restoreNotice: false });
    },
    reset: () => {
      const fresh = emptySession();
      set({
        completedSteps: fresh.completedSteps,
        selectedStoreId: fresh.selectedStoreId,
        paused: fresh.paused,
        restoreNotice: false,
      });
      clearSession(storage);
    },
  }));

  let previous = store.getState();
  store.subscribe((state) => {
    const changed =
      state.completedSteps !== previous.completedSteps ||
      state.selectedStoreId !== previous.selectedStoreId ||
      state.paused !== previous.paused;
    previous = state;
    if (changed) {
      saveSession(storage, {
        completedSteps: state.completedSteps,
        selectedStoreId: state.selectedStoreId,
        paused: state.paused,
      });
    }
  });

  return store;
}

/** The app store, created once from the default storage. Restores before the router is created. */
export const sessionStore: SessionStore = createSessionStore(getDefaultStorage());

export function useSession<T>(selector: (state: SessionState) => T): T {
  return useStore(sessionStore, selector);
}
