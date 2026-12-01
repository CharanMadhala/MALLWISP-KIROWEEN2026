import { createDemoItems, isDemoPrompt } from '../../domain/shopping/demo';
import { MAX_DRAFT_LENGTH, isUnmatched } from '../../domain/shopping/types';
import type { ShoppingItem } from '../../domain/shopping/types';
import type { AssistantFailure, AssistantService } from './assistant-service';

/** At most two clarification rounds per item (product.md, Screen 2). The client counts; the model never does. */
export const MAX_CLARIFICATION_ROUNDS = 2;

export type AssistantPhase = 'idle' | 'loading' | 'clarifying' | 'ready' | 'failed';

export interface ActiveQuestion {
  itemId: string;
  itemName: string;
  text: string;
  round: number;
}

export interface AssistantSnapshot {
  phase: AssistantPhase;
  /** Set when the last request failed. While clarifying, the question stays and the failure shows beside it. */
  failure: AssistantFailure | undefined;
  question: ActiveQuestion | undefined;
  /** The list being built. It reaches the session only through `onDone`. */
  items: readonly ShoppingItem[];
  unmatchedCount: number;
  /** True when the list came from the built-in demo items because the AI could not answer the demo prompt. */
  usedFallback: boolean;
}

export interface DoneInfo {
  usedFallback: boolean;
}

export interface AssistantController {
  getSnapshot: () => AssistantSnapshot;
  subscribe: (listener: () => void) => () => void;
  understand: (text: string) => Promise<void>;
  answer: (text: string) => Promise<void>;
  skip: () => void;
  useDemoList: () => void;
  /** After unmatched items were shown: accept the list and continue. */
  continueToList: () => void;
  /** Ignore any request still in flight. */
  dispose: () => void;
}

interface Pending {
  itemId: string;
  text: string;
  round: number;
}

const INITIAL: AssistantSnapshot = {
  phase: 'idle',
  failure: undefined,
  question: undefined,
  items: [],
  unmatchedCount: 0,
  usedFallback: false,
};

/**
 * The assistant's state machine, without React. A request counter makes late answers harmless:
 * only the newest request may change the state. `onDone` receives the finished list exactly once per run.
 */
export function createAssistantController(
  service: AssistantService,
  onDone: (items: ShoppingItem[], info: DoneInfo) => void,
): AssistantController {
  let snapshot: AssistantSnapshot = INITIAL;
  let queue: Pending[] = [];
  let counter = 0;
  const listeners = new Set<() => void>();

  function set(patch: Partial<AssistantSnapshot>) {
    snapshot = { ...snapshot, ...patch };
    for (const listener of listeners) listener();
  }

  function questionFor(pending: Pending | undefined, items: readonly ShoppingItem[]): ActiveQuestion | undefined {
    if (pending === undefined) return undefined;
    const item = items.find((candidate) => candidate.id === pending.itemId);
    return { itemId: pending.itemId, itemName: item?.name ?? '', text: pending.text, round: pending.round };
  }

  function finish(items: readonly ShoppingItem[], usedFallback: boolean) {
    const unmatchedCount = items.filter(isUnmatched).length;
    if (unmatchedCount > 0 && !usedFallback) {
      set({ phase: 'ready', failure: undefined, question: undefined, items, unmatchedCount, usedFallback });
      return;
    }
    set({ phase: 'idle', failure: undefined, question: undefined, items, unmatchedCount, usedFallback });
    onDone([...items], { usedFallback });
  }

  function advance(items: readonly ShoppingItem[], usedFallback: boolean) {
    const next = queue[0];
    if (next === undefined) {
      finish(items, usedFallback);
      return;
    }
    set({ phase: 'clarifying', failure: undefined, question: questionFor(next, items), items });
  }

  function flag(items: readonly ShoppingItem[], itemId: string): ShoppingItem[] {
    return items.map((item) => (item.id === itemId ? { ...item, flagged: true } : item));
  }

  return {
    getSnapshot: () => snapshot,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    async understand(text) {
      const trimmed = text.trim();
      if (snapshot.phase === 'loading' || trimmed === '' || trimmed.length > MAX_DRAFT_LENGTH) return;
      counter += 1;
      const token = counter;
      queue = [];
      set({ phase: 'loading', failure: undefined, question: undefined, items: [], unmatchedCount: 0, usedFallback: false });
      const outcome = await service.extract(trimmed);
      if (token !== counter) return;
      if (!outcome.ok) {
        if (isDemoPrompt(trimmed)) {
          finish(createDemoItems(), true);
          return;
        }
        set({ phase: 'failed', failure: outcome.reason });
        return;
      }
      queue = outcome.items.flatMap((item): Pending[] => {
        const first = outcome.questions[item.id]?.[0];
        return first === undefined ? [] : [{ itemId: item.id, text: first, round: 1 }];
      });
      advance(outcome.items, false);
    },

    async answer(text) {
      const trimmed = text.trim();
      const pending = queue[0];
      if (snapshot.phase !== 'clarifying' || pending === undefined || trimmed === '') return;
      const item = snapshot.items.find((candidate) => candidate.id === pending.itemId);
      if (item === undefined) return;
      counter += 1;
      const token = counter;
      set({ phase: 'loading', failure: undefined });
      const outcome = await service.clarify(item, trimmed);
      if (token !== counter) return;
      if (!outcome.ok) {
        set({ phase: 'clarifying', failure: outcome.reason });
        return;
      }
      const replaced = snapshot.items.map((candidate) => (candidate.id === item.id ? outcome.item : candidate));
      const stillUnclear = outcome.questions[0];
      queue = queue.slice(1);
      if (stillUnclear !== undefined && pending.round < MAX_CLARIFICATION_ROUNDS) {
        queue = [{ itemId: item.id, text: stillUnclear, round: pending.round + 1 }, ...queue];
        advance(replaced, false);
        return;
      }
      advance(stillUnclear !== undefined ? flag(replaced, item.id) : replaced, false);
    },

    skip() {
      const pending = queue[0];
      if (snapshot.phase !== 'clarifying' || pending === undefined) return;
      queue = queue.slice(1);
      advance(flag(snapshot.items, pending.itemId), false);
    },

    useDemoList() {
      counter += 1;
      queue = [];
      finish(createDemoItems(), false);
    },

    continueToList() {
      if (snapshot.phase !== 'ready') return;
      const items = snapshot.items;
      set({ phase: 'idle', unmatchedCount: items.filter(isUnmatched).length });
      onDone([...items], { usedFallback: false });
    },

    dispose() {
      counter += 1;
      listeners.clear();
    },
  };
}
