import { z } from 'zod';
import {
  MAX_BUDGET_RUPEES,
  MAX_ITEMS,
  MAX_NAME_LENGTH,
  UNSUPPORTED_CATEGORY,
} from '../../domain/shopping/types';
import type { ShoppingItem } from '../../domain/shopping/types';
import type { QuestionMap } from './assistant-service';

/**
 * The client's own check of an extraction answer. The server already validated against the taxonomy;
 * the browser still trusts nothing it receives, so every field is bounded again here.
 */
const itemSchema = z.object({
  name: z.string().trim().min(1).max(MAX_NAME_LENGTH),
  category: z.string().regex(/^[a-z][a-z0-9.-]{0,63}$/),
  subcategory: z.string().min(1).max(60).optional(),
  brands: z.array(z.string().trim().min(1).max(60)).max(10),
  budgetRupees: z.number().positive().finite().optional(),
  useCase: z.string().max(200).optional(),
  notes: z.string().max(500).optional(),
  attributes: z.record(z.string().min(1).max(32), z.string().min(1).max(60).optional()),
  clarifications: z.array(z.string().trim().min(1).max(300)).max(3),
});

export const extractionDataSchema = z.object({
  result: z.object({
    items: z.array(itemSchema).max(MAX_ITEMS),
    unsupported: z.array(z.string().trim().min(1).max(200)).max(MAX_ITEMS),
  }),
});

export const envelopeSchema = z.union([
  z.object({ ok: z.literal(true), data: z.unknown() }),
  z.object({ ok: z.literal(false), error: z.object({ code: z.string().max(40) }) }),
]);

type ParsedItem = z.infer<typeof itemSchema>;

function toItem(parsed: ParsedItem, id: string): ShoppingItem {
  const attributes: Record<string, string> = {};
  for (const [key, value] of Object.entries(parsed.attributes)) {
    if (value !== undefined) attributes[key] = value;
  }
  const rounded = parsed.budgetRupees === undefined ? undefined : Math.round(parsed.budgetRupees);
  const budgetOk = rounded !== undefined && rounded >= 1 && rounded <= MAX_BUDGET_RUPEES;
  const unmatched = parsed.category === UNSUPPORTED_CATEGORY;
  return {
    id,
    name: parsed.name,
    category: parsed.category,
    ...(parsed.subcategory !== undefined ? { subcategory: parsed.subcategory } : {}),
    brands: parsed.brands,
    ...(budgetOk ? { budgetRupees: rounded } : {}),
    ...(parsed.useCase !== undefined ? { useCase: parsed.useCase } : {}),
    ...(parsed.notes !== undefined ? { notes: parsed.notes } : {}),
    attributes,
    flagged: unmatched,
    source: 'ai',
  };
}

export type MappedExtraction = { items: ShoppingItem[]; questions: QuestionMap } | undefined;

/** Validates the `data` of a successful extract response and turns it into shopping items. Undefined when invalid. */
export function mapExtraction(data: unknown): MappedExtraction {
  const parsed = extractionDataSchema.safeParse(data);
  if (!parsed.success) return undefined;
  const { items: rawItems, unsupported } = parsed.data.result;
  const items: ShoppingItem[] = [];
  const questions: QuestionMap = {};
  for (const raw of rawItems) {
    const id = `item-${String(items.length + 1)}`;
    items.push(toItem(raw, id));
    if (raw.clarifications.length > 0) questions[id] = raw.clarifications;
  }
  for (const name of unsupported) {
    if (items.length >= MAX_ITEMS) break;
    items.push({
      id: `item-${String(items.length + 1)}`,
      name: name.slice(0, MAX_NAME_LENGTH),
      category: UNSUPPORTED_CATEGORY,
      brands: [],
      attributes: {},
      flagged: true,
      source: 'ai',
    });
  }
  return { items, questions };
}

/** Validates the `data` of a successful clarify response: one replacement item that keeps the given id. */
export function mapClarification(
  data: unknown,
  id: string,
): { item: ShoppingItem; questions: string[] } | undefined {
  const parsed = extractionDataSchema.safeParse(data);
  const first = parsed.success ? parsed.data.result.items[0] : undefined;
  if (first === undefined) return undefined;
  return { item: toItem(first, id), questions: first.clarifications };
}
