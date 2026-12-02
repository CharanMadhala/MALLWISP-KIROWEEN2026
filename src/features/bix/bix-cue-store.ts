import { useEffect } from 'react';
import { createStore, useStore } from 'zustand';

import type { CompanionCue } from './companion-state';

export const bixCueStore = createStore<{ cue: CompanionCue | undefined }>()(() => ({ cue: undefined }));

export function useBixCueValue(): CompanionCue | undefined {
  return useStore(bixCueStore, (state) => state.cue);
}

/** A screen calls this with its current cue (or undefined). The cue clears when the screen unmounts. */
export function useBixCue(cue: CompanionCue | undefined): void {
  useEffect(() => {
    bixCueStore.setState({ cue });
  }, [cue]);
  useEffect(
    () => () => {
      bixCueStore.setState({ cue: undefined });
    },
    [],
  );
}
