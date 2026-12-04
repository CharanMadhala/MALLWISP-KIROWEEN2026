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

export const SCHEMA_VERSION = 7;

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
  /** S12: the store of a `store` or `visit` item. Optional, so saved v7 sessions still load. */
  storeId: z.string().regex(/^(ST-[A-Z]+-\d{3}|KS-[A-Z]+-\d{2})$/).optional(),
});

/** Most products one item can have chosen at once (each can be a different store). */
export const MAX_CHOICES_PER_ITEM = 8;

/** Chosen products by item id (S12: several per item). Product ids are catalogue ids such as PR-SHOE-0001. */
export const ChosenProductsSchema = z
  .record(
    z.string().regex(/^item-\d{1,4}$/),
    z
      .array(z.string().regex(/^PR-[A-Z0-9]+-\d{4}$/))
      .min(1)
      .max(MAX_CHOICES_PER_ITEM)
      .refine((ids) => new Set(ids).size === ids.length),
  )
  .refine((chosen) => Object.keys(chosen).length <= MAX_ITEMS);

/** The confirmed start: a graph node and the label shown to the shopper. Re-validated against the data on use. */
export const StartSchema = z.strictObject({
  nodeId: z.string().regex(/^[A-Z]{2,3}-N\d{3,4}$/),
  label: z.string().trim().min(1).max(120),
  floor: z.string().regex(/^[A-Z]{2,3}$/),
});

const PlaceIdSchema = z.string().regex(/^[A-Z]{2}-[A-Za-z0-9-]{1,40}$/);
const NodeIdSchema = z.string().regex(/^[A-Z]{2,3}-N\d{3,4}$/);

/**
 * Navigation progress (S7), with the store checklist, walking totals and exit guidance (S8). Only compact progress is stored; the route is derived from the graph on use,
 * and the ids are checked against the data again there (decision 0022).
 */
export const NavigationSchema = z
  .strictObject({
    anchorNodeId: NodeIdSchema,
    order: z.array(PlaceIdSchema).max(14),
    confirmedCheckpoints: z.number().int().min(0).max(200),
    instructionsDone: z.number().int().min(0).max(201),
    reachedStopIds: z.array(PlaceIdSchema).max(14),
    skippedStopIds: z.array(PlaceIdSchema).max(20),
    facilityStopIds: z.array(PlaceIdSchema).max(20),
    arrivedStopId: PlaceIdSchema.nullable(),
    purchasedItemIds: z.array(z.string().regex(/^item-\d{1,4}$/)).max(MAX_ITEMS),
    /** Where each bought item was ticked (S12), so later stores can say it is already bought. */
    purchasedAt: z.record(z.string().regex(/^item-\d{1,4}$/), PlaceIdSchema),
    doneStoreIds: z.array(PlaceIdSchema).max(14),
    walkedM: z.number().min(0).max(100_000),
    walkedMs: z.number().int().min(0).max(100_000_000),
    exiting: z.boolean(),
  })
  .refine((n) => n.instructionsDone === n.confirmedCheckpoints || n.instructionsDone === n.confirmedCheckpoints + 1)
  .refine((n) => new Set(n.order).size === n.order.length)
  .refine((n) => new Set(n.purchasedItemIds).size === n.purchasedItemIds.length)
  .refine((n) => new Set(n.doneStoreIds).size === n.doneStoreIds.length);

export const PREFERENCES = ['lift', 'escalator', 'stairs'] as const;
const StoreIdSchema = z.string().refine(isValidStoreId);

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
  start: StartSchema.nullable(),
  preference: z.enum(PREFERENCES),
  manualOrder: z.array(StoreIdSchema).max(8).nullable(),
  removedStoreIds: z.array(StoreIdSchema).max(20),
  navigation: NavigationSchema.nullable(),
});

export type NavigationProgress = z.infer<typeof NavigationSchema>;
export type Start = z.infer<typeof StartSchema>;
export type Preference = (typeof PREFERENCES)[number];

export interface Session {
  schemaVersion: typeof SCHEMA_VERSION;
  completedSteps: CompletedSteps;
  selectedStoreId: string | null;
  paused: boolean;
  shoppingList: ShoppingItem[];
  assistantDraft: string;
  chosenProducts: Record<string, string[]>;
  start: Start | null;
  preference: Preference;
  manualOrder: string[] | null;
  removedStoreIds: string[];
  navigation: NavigationProgress | null;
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
    start: null,
    preference: 'escalator',
    manualOrder: null,
    removedStoreIds: [],
    navigation: null,
  };
}

/** Parses untrusted data. Returns undefined when it is not a valid session. */
export function parseSession(value: unknown): Session | undefined {
  const result = SessionSchema.safeParse(value);
  return result.success ? result.data : undefined;
}
