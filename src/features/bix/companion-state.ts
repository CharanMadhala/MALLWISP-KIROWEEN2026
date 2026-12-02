import { BIX_MANIFEST } from '../../assets/bix/manifest';
import type { BixPoseEntry, BixPose } from '../../assets/bix/manifest';

/** Composed expressions from bix.md section 5. They are the approved sprite plus CSS shapes and Lucide icons, never new art. */
export type CompanionExpression = 'none' | 'route-planning' | 'floor-transition' | 'curious';

export type CompanionState =
  | 'welcome'
  | 'resume'
  | 'helper'
  | 'curious'
  | 'thinking'
  | 'route-planning'
  | 'planning'
  | 'floor-transition'
  | 'guiding'
  | 'confused'
  | 'paused'
  | 'empty'
  | 'celebrating';

/** What a screen tells the companion while it is mounted. Screens push cues only; the mapping lives here. */
export type CompanionCue =
  | 'thinking'
  | 'route-planning'
  | 'route-ready'
  | 'no-route'
  | 'no-match'
  | 'ambiguous'
  | 'error'
  | 'purchased'
  | 'floor-transition'
  | 'turn'
  | 'resumed'
  | 'empty';

export interface Companion {
  state: CompanionState;
  pose: BixPose;
  expression: CompanionExpression;
  /** About ten words or fewer. */
  line: string;
}

export const STATE_TABLE: Readonly<Record<CompanionState, Omit<Companion, 'state'>>> = {
  welcome: { pose: 'friendly-wave', expression: 'none', line: "Hi, I'm Bix! Ready when you are." },
  resume: { pose: 'flying-wave', expression: 'none', line: "Welcome back! Let's carry on." },
  helper: { pose: 'friendly-wave', expression: 'none', line: "I'm here if you need me." },
  curious: { pose: 'friendly-wave', expression: 'curious', line: 'Tell me what you are looking for.' },
  thinking: { pose: 'thinking', expression: 'none', line: "I'm checking the catalogue..." },
  'route-planning': { pose: 'thinking', expression: 'route-planning', line: 'Working out your route...' },
  planning: { pose: 'flying', expression: 'none', line: 'Planning your trip!' },
  'floor-transition': { pose: 'flying', expression: 'floor-transition', line: 'Changing floors now.' },
  guiding: { pose: 'pointing', expression: 'none', line: 'This way!' },
  confused: { pose: 'confused', expression: 'none', line: "Hmm, I'm not sure. Can you help me?" },
  paused: { pose: 'resting', expression: 'none', line: 'Resting until you are back.' },
  empty: { pose: 'resting', expression: 'none', line: 'Nothing here yet.' },
  celebrating: { pose: 'celebrating', expression: 'none', line: 'Great, well done!' },
};

const CUE_STATE: Readonly<Record<CompanionCue, CompanionState>> = {
  thinking: 'thinking',
  'route-planning': 'route-planning',
  'route-ready': 'celebrating',
  'no-route': 'confused',
  'no-match': 'confused',
  ambiguous: 'confused',
  error: 'confused',
  purchased: 'celebrating',
  'floor-transition': 'floor-transition',
  turn: 'guiding',
  resumed: 'resume',
  empty: 'empty',
};

/** The state a screen shows when it has pushed no cue. */
export function pathState(pathname: string): CompanionState {
  if (pathname === '/') return 'welcome';
  if (pathname === '/assistant' || pathname === '/start') return 'curious';
  if (pathname === '/planning') return 'planning';
  if (pathname === '/navigate') return 'guiding';
  if (pathname === '/done') return 'celebrating';
  return 'helper';
}

/** Cue first, then the paused journey, then the screen. Pure. */
export function deriveCompanion(input: { pathname: string; paused: boolean; cue: CompanionCue | undefined }): Companion {
  const state: CompanionState =
    input.cue !== undefined ? CUE_STATE[input.cue] : input.paused ? 'paused' : pathState(input.pathname);
  return { state, ...STATE_TABLE[state] };
}

/** True when the pose must sit on a light tile over a dark background. Reads the manifest's `nightApproved`. */
export function needsTile(pose: BixPose, manifest: readonly BixPoseEntry[] = BIX_MANIFEST): boolean {
  const entry = manifest.find((candidate) => candidate.pose === pose);
  return entry === undefined || !entry.nightApproved;
}
