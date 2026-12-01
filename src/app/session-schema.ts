import { z } from 'zod';
import {
  MAX_BUDGET_RUPEES,
  MAX_DRAFT_LENGTH,
  MAX_ITEMS,
  MAX_NAME_LENGTH,
} from '../domain/shopping/types';
import type { ShoppingItem } from '../domain/shopping/types';
import { isValidCompletedSet, JOURNEY_STEPS } from './journey';
import type { CompletedSteps } from './journey';
import { isValidStoreId } from './route-table';

// Zod 4 compiles parsers with `new Function`, which a strict CSP (no unsafe-eval) reports as a violation.
z.config({ jitless: true });

export const SCHEMA_VERSION = 3;

/** One shopping item as stored. Stored data is untrusted, so every field is bounded. */
export const ShoppingItemSchema = z.strictObject({
  id: z.string().regex(/^item-\d{1,4}$/),
  name: z.string().trim().min(1).max(MAX_NAME_LENGTH),
  category: z.string().regex(/^[a-z][a-z0-9.-]{0,63}$/),
  subcategory: z.string().min(1).max(60).optional(),
  brands: z.array(z.string().min(1).max(60)).max(10),
  budgetRupees: z.number().int().min(1).max(MAX_BUDGET_RUPEES).optional(),
  useCase: z.string().max(200).optional(),
  notes: z.string().max(500).optional(),
  attributes: z.record(z.string().min(1).max(32), z.string().min(1).max(60)),
  flagged: z.boolean(),
  source: z.enum(['ai', 'demo', 'manual']),
});

/** Chosen products by item id. Product ids are catalogue ids such as PR-SHOE-0001. */
export const ChosenProductsSchema = z
  .record(z.string().regex(/^item-\d{1,4}$/), z.string().regex(/^PR-[A-Z0-9]+-\d{4}$/))
  .refine((chosen) => Object.keys(chosen).length <= MAX_ITEMS);

/** Strict schema for the persisted session. Stored data is untrusted and must pass this before use. */
export const SessionSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  completedSteps: z.array(z.enum(JOURNEY_STEPS)).refine(isValidCompletedSet),
  selectedStoreId: z.string().refine(isValidStoreId).nullable(),
  paused: z.boolean(),
  shoppingList: z
    .array(ShoppingItemSchema)
    .max(MAX_ITEMS)
    .refine((items) => new Set(items.map((item) => item.id)).size === items.length),
  assistantDraft: z.string().max(MAX_DRAFT_LENGTH),
  chosenProducts: ChosenProductsSchema,
});

export interface Session {
  schemaVersion: typeof SCHEMA_VERSION;
  completedSteps: CompletedSteps;
  selectedStoreId: string | null;
  paused: boolean;
  shoppingList: ShoppingItem[];
  assistantDraft: string;
  chosenProducts: Record<string, string>;
}

export function emptySession(): Session {
  return {
    schemaVersion: SCHEMA_VERSION,
    completedSteps: [],
    selectedStoreId: null,
    paused: false,
    shoppingList: [],
    assistantDraft: '',
    chosenProducts: {},
  };
}

/** Parses untrusted data. Returns undefined when it is not a valid session. */
export function parseSession(value: unknown): Session | undefined {
  const result = SessionSchema.safeParse(value);
  return result.success ? result.data : undefined;
}
