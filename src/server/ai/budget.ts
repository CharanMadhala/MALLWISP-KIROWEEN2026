import { logAi } from './log';

export type BudgetRequest =
  | { type: 'extraction' }
  | { type: 'clarification'; itemKey: string }
  | { type: 'location'; attemptKey: string };

export type BudgetResult = { ok: true; refund: () => void } | { ok: false };

export const BUDGET_LIMITS = { extraction: 1, clarificationPerItem: 2, locationPerAttempt: 1 } as const;
const MAX_SESSIONS = 2000;

export interface CallBudget {
  consume(sessionId: string, request: BudgetRequest): BudgetResult;
}

interface SessionCounts {
  extraction: number;
  clarification: Map<string, number>;
  location: Map<string, number>;
}

/**
 * Counts AI calls per journey session: 1 extraction, 2 clarifications per item and 1 location
 * call per attempt. In memory, so it is per function instance (not durable). `refund` gives a
 * call back when the AI did not answer, so a failed call does not use up the shopper's retry.
 */
export function createCallBudget(): CallBudget {
  const sessions = new Map<string, SessionCounts>();

  function sessionFor(id: string): SessionCounts {
    let counts = sessions.get(id);
    if (counts === undefined) {
      if (sessions.size >= MAX_SESSIONS) {
        const oldest = sessions.keys().next();
        if (oldest.done !== true) sessions.delete(oldest.value);
      }
      counts = { extraction: 0, clarification: new Map(), location: new Map() };
      sessions.set(id, counts);
    }
    return counts;
  }

  return {
    consume(sessionId, request) {
      const counts = sessionFor(sessionId);
      let count: number;
      let refund: () => void;
      if (request.type === 'extraction') {
        if (counts.extraction >= BUDGET_LIMITS.extraction) return deny(request.type);
        counts.extraction += 1;
        count = counts.extraction;
        refund = () => void (counts.extraction -= 1);
      } else {
        const map = request.type === 'clarification' ? counts.clarification : counts.location;
        const key = request.type === 'clarification' ? request.itemKey : request.attemptKey;
        const limit = request.type === 'clarification' ? BUDGET_LIMITS.clarificationPerItem : BUDGET_LIMITS.locationPerAttempt;
        const used = map.get(key) ?? 0;
        if (used >= limit) return deny(request.type);
        map.set(key, used + 1);
        count = used + 1;
        refund = () => void map.set(key, Math.max(0, (map.get(key) ?? 1) - 1));
      }
      logAi({ event: 'budget', kind: request.type, count });
      return { ok: true, refund };
    },
  };
}

function deny(kind: string): BudgetResult {
  logAi({ event: 'budget_exceeded', code: 'rate_limited', kind });
  return { ok: false };
}
