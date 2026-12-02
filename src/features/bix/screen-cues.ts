import type { CompanionCue } from './companion-state';

/** How long a one-off cue stays (milliseconds). */
export const PURCHASED_CUE_MS = 2500;
export const RESUMED_CUE_MS = 3000;

export interface NavigationCueInput {
  /** The floor-change confirmation is open. */
  floorPending: boolean;
  /** The lift scene is playing after a confirmed floor change. */
  transitioning: boolean;
  /** The journey was just resumed. */
  resumed: boolean;
  /** Kind of the current instruction, if any. */
  instructionKind: 'walk' | 'turn' | 'connector' | 'arrival' | undefined;
}

/** The cue Navigation pushes to the companion. Floor changes win, then a fresh resume, then a turn. */
export function navigationCue(input: NavigationCueInput): CompanionCue | undefined {
  if (input.floorPending || input.transitioning) return 'floor-transition';
  if (input.resumed) return 'resumed';
  if (input.instructionKind === 'turn') return 'turn';
  return undefined;
}

/** Store: celebrate for a moment after an item is marked bought. */
export function storeCue(purchasedRecently: boolean): CompanionCue | undefined {
  return purchasedRecently ? 'purchased' : undefined;
}

/** A screen with nothing to show asks the companion to rest; otherwise its own cue (if any) stands. */
export function emptyCue(isEmpty: boolean, otherwise: CompanionCue | undefined = undefined): CompanionCue | undefined {
  return isEmpty ? 'empty' : otherwise;
}
