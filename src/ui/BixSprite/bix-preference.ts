import { useSyncExternalStore } from 'react';
import { createStore } from 'zustand';
import { z } from 'zod';

import { getDefaultStorage } from '../../app/session-persistence';
import type { StorageLike } from '../../app/session-persistence';

export const BIX_PREFERENCE_KEY = 'mallwisp.bix.v1';

const preferenceSchema = z.object({ v: z.literal(1), hidden: z.boolean() });

/** True only for a valid stored `{ v: 1, hidden: true }`. Missing, corrupt or unknown values mean Bix is shown. */
export function parseHidden(raw: string | null): boolean {
  if (raw === null) return false;
  try {
    const parsed = preferenceSchema.safeParse(JSON.parse(raw));
    return parsed.success && parsed.data.hidden;
  } catch {
    return false;
  }
}

export interface BixPreferenceState {
  hidden: boolean;
  setHidden: (hidden: boolean) => void;
}

/** Own store outside the session, so Start over never clears it and the session schema is untouched. */
export function createBixPreferenceStore(storage: StorageLike) {
  let initial = false;
  try {
    initial = parseHidden(storage.getItem(BIX_PREFERENCE_KEY));
  } catch {
    initial = false;
  }
  return createStore<BixPreferenceState>()((set) => ({
    hidden: initial,
    setHidden: (hidden) => {
      set({ hidden });
      try {
        storage.setItem(BIX_PREFERENCE_KEY, JSON.stringify({ v: 1, hidden }));
      } catch {
        // Storage is blocked or full. The choice still holds for this visit.
      }
    },
  }));
}

export const bixPreferenceStore = createBixPreferenceStore(getDefaultStorage());

/** Subscribes with the same snapshot on the server and the client, so static renders (tests) see the current value. */
export function useBixHidden(): boolean {
  const read = () => bixPreferenceStore.getState().hidden;
  return useSyncExternalStore(bixPreferenceStore.subscribe, read, read);
}
