import type { Candidate, Confidence, Resolution } from '../../domain/location';

export type Phase = 'idle' | 'resolving' | 'candidates' | 'needs-detail' | 'ai-unavailable' | 'confirm';
export type ManualMode = 'none' | 'list' | 'tap';

export interface LocationState {
  phase: Phase;
  /** What the shopper typed. Kept on every failure; never stored in the session. */
  text: string;
  candidates: readonly Candidate[];
  question: string | undefined;
  /** The radio selected among `candidates`. */
  selectedId: string | undefined;
  /** The place shown for confirmation. */
  chosen: Candidate | undefined;
  confidence: Confidence;
  manual: ManualMode;
  /** The floor the map shows. */
  floor: string;
  /** A plain message after a failed AI call or a rejected answer. */
  message: string | undefined;
}

export function initialState(floor: string, text = ''): LocationState {
  return {
    phase: 'idle',
    text,
    candidates: [],
    question: undefined,
    selectedId: undefined,
    chosen: undefined,
    confidence: 'none',
    manual: 'none',
    floor,
    message: undefined,
  };
}

export type LocationAction =
  | { type: 'edit'; text: string }
  /** S12: a selected example chip pressed again: empty text and no result. */
  | { type: 'clear' }
  | { type: 'resolving' }
  | { type: 'resolved'; resolution: Resolution }
  | { type: 'ai-failed'; message: string; candidates?: readonly Candidate[] }
  | { type: 'select'; id: string }
  | { type: 'use-selected' }
  | { type: 'pick'; candidate: Candidate }
  | { type: 'reject' }
  | { type: 'manual'; mode: ManualMode }
  | { type: 'floor'; floor: string };

function fromResolution(state: LocationState, resolution: Resolution): LocationState {
  const base = { ...state, question: resolution.question, message: undefined, manual: 'none' as const };
  const first = resolution.candidates[0];
  if (resolution.confidence === 'none' || first === undefined) {
    return { ...base, phase: 'needs-detail', candidates: [], selectedId: undefined, chosen: undefined, confidence: 'none', manual: 'list' };
  }
  if (resolution.candidates.length === 1 && resolution.confidence === 'exact') {
    return { ...base, phase: 'confirm', candidates: resolution.candidates, selectedId: first.id, chosen: first, confidence: 'exact', floor: first.floor };
  }
  return { ...base, phase: 'candidates', candidates: resolution.candidates, selectedId: undefined, chosen: undefined, confidence: resolution.confidence };
}

/** Pure reducer for Screen 7. Nothing here starts a request; the screen calls the resolver and the service. */
export function reduce(state: LocationState, action: LocationAction): LocationState {
  switch (action.type) {
    case 'edit':
      return { ...state, text: action.text };
    case 'resolving':
      return { ...state, phase: 'resolving', message: undefined, chosen: undefined };
    case 'resolved':
      return fromResolution(state, action.resolution);
    case 'ai-failed':
      return {
        ...state,
        phase: 'ai-unavailable',
        message: action.message,
        chosen: undefined,
        manual: 'list',
        candidates: action.candidates ?? [],
        selectedId: undefined,
        question: action.candidates === undefined || action.candidates.length === 0 ? undefined : 'Is one of these where you are?',
      };
    case 'select':
      return state.candidates.some((c) => c.id === action.id) ? { ...state, selectedId: action.id } : state;
    case 'use-selected': {
      const chosen = state.candidates.find((c) => c.id === state.selectedId);
      if (chosen === undefined) return state;
      return { ...state, phase: 'confirm', chosen, floor: chosen.floor, confidence: state.confidence === 'none' ? 'probable' : state.confidence };
    }
    case 'pick':
      return { ...state, phase: 'confirm', chosen: action.candidate, selectedId: action.candidate.id, floor: action.candidate.floor, confidence: 'exact', message: undefined };
    case 'clear':
      return { ...state, text: '', phase: 'idle', chosen: undefined, candidates: [], selectedId: undefined, question: undefined, message: undefined, manual: 'none' };
    case 'reject':
      return { ...state, phase: 'idle', chosen: undefined, candidates: [], selectedId: undefined, question: undefined, message: undefined, manual: 'none' };
    case 'manual':
      return { ...state, manual: action.mode };
    case 'floor':
      return { ...state, floor: action.floor };
  }
}
