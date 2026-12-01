import type { ShoppingItem } from '../../domain/shopping/types';

export type AssistantFailure =
  | 'unavailable'
  | 'timeout'
  | 'rate_limited'
  | 'invalid'
  | 'blocked'
  | 'bad_request';

/** Questions the assistant wants answered, keyed by item id. Each list has at most three entries. */
export type QuestionMap = Record<string, string[]>;

export type ExtractOutcome =
  | { ok: true; items: ShoppingItem[]; questions: QuestionMap }
  | { ok: false; reason: AssistantFailure };

export type ClarifyOutcome =
  | { ok: true; item: ShoppingItem; questions: string[] }
  | { ok: false; reason: AssistantFailure };

/** What the assistant screen needs from the AI layer. The HTTP version calls the Netlify function. */
export interface AssistantService {
  extract(text: string): Promise<ExtractOutcome>;
  clarify(item: ShoppingItem, answer: string): Promise<ClarifyOutcome>;
}

/** A short, plain sentence for a failure, with a next action. Never blames the shopper. */
export function failureMessage(reason: AssistantFailure): string {
  switch (reason) {
    case 'timeout':
      return 'The assistant took too long to answer. Your text is safe. Try again, add items by hand, or use the demo list.';
    case 'rate_limited':
      return 'The assistant is busy right now. Your text is safe. Try again in a few minutes, add items by hand, or use the demo list.';
    case 'blocked':
      return 'The assistant could not read that request. Your text is safe. Try rewording it, add items by hand, or use the demo list.';
    case 'bad_request':
      return 'That text could not be sent. Check its length, or add items by hand.';
    case 'invalid':
    case 'unavailable':
      return "Bix couldn't reach the assistant right now. Your text is safe. Try again, add items by hand, or use the demo list.";
  }
}
