import { z } from 'zod';

import { isValidCompletedSet, JOURNEY_STEPS } from './journey';
import type { CompletedSteps } from './journey';
import { isValidStoreId } from './route-table';

// Zod 4 compiles parsers with `new Function`, which a strict CSP (no unsafe-eval) reports as a violation.
z.config({ jitless: true });

export const SCHEMA_VERSION = 1;

/** Strict schema for the persisted session. Stored data is untrusted and must pass this before use. */
export const SessionSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  completedSteps: z.array(z.enum(JOURNEY_STEPS)).refine(isValidCompletedSet),
  selectedStoreId: z.string().refine(isValidStoreId).nullable(),
  paused: z.boolean(),
});

export interface Session {
  schemaVersion: typeof SCHEMA_VERSION;
  completedSteps: CompletedSteps;
  selectedStoreId: string | null;
  paused: boolean;
}

export function emptySession(): Session {
  return { schemaVersion: SCHEMA_VERSION, completedSteps: [], selectedStoreId: null, paused: false };
}

/** Parses untrusted data. Returns undefined when it is not a valid session. */
export function parseSession(value: unknown): Session | undefined {
  const result = SessionSchema.safeParse(value);
  return result.success ? result.data : undefined;
}
