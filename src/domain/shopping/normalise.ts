import { MAX_BUDGET_RUPEES } from './types';

export type BudgetParse = { ok: true; value: number | undefined } | { ok: false };

/**
 * Reads a budget typed by a shopper: empty means no budget; `4000`, `4,000` and `₹4,000` are 4000.
 * Decimals, negatives, zero, words and values above the limit are rejected.
 */
export function parseBudget(text: string): BudgetParse {
  const compact = text.replace(/[₹\s]/g, '').replace(/^rs\.?/i, '');
  if (compact === '') return { ok: true, value: undefined };
  if (!/^\d+(,\d+)*$/.test(compact)) return { ok: false };
  const value = Number(compact.replace(/,/g, ''));
  if (!Number.isSafeInteger(value) || value < 1 || value > MAX_BUDGET_RUPEES) return { ok: false };
  return { ok: true, value };
}

/** Lowercase, collapse whitespace and drop trailing punctuation, for comparing typed text with a known prompt. */
export function normaliseText(text: string): string {
  return text
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.!?\s]+$/, '');
}

/** Splits "Nike, Adidas" into trimmed, non-empty brand names (at most 10, each at most 60 characters). */
export function parseBrands(text: string): string[] {
  return text
    .split(/[,;]|\bor\b/i)
    .map((part) => part.trim().slice(0, 60))
    .filter((part) => part !== '')
    .slice(0, 10);
}
