import { parseSession, SCHEMA_VERSION } from './session-schema';
import type { Session } from './session-schema';

export const SESSION_KEY = 'mallwisp.session';

/** The part of the Web Storage API this module uses. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type LoadResult =
  | { status: 'empty' }
  | { status: 'restored'; session: Session }
  | { status: 'discarded' };

/** Reads and validates the stored session. Never throws. Invalid data is removed and reported as discarded. */
export function loadSession(storage: StorageLike): LoadResult {
  let raw: string | null;
  try {
    raw = storage.getItem(SESSION_KEY);
  } catch {
    return { status: 'discarded' };
  }
  if (raw === null) return { status: 'empty' };

  let session: Session | undefined;
  try {
    session = parseSession(JSON.parse(raw));
  } catch {
    session = undefined;
  }
  if (session === undefined) {
    clearSession(storage);
    return { status: 'discarded' };
  }
  return { status: 'restored', session };
}

export function saveSession(storage: StorageLike, session: Omit<Session, 'schemaVersion'>): void {
  try {
    storage.setItem(SESSION_KEY, JSON.stringify({ ...session, schemaVersion: SCHEMA_VERSION }));
  } catch {
    // Storage is full or blocked. The in-memory session keeps working.
  }
}

export function clearSession(storage: StorageLike): void {
  try {
    storage.removeItem(SESSION_KEY);
  } catch {
    // Storage is blocked. Nothing else to do.
  }
}

/** An in-memory storage, used when localStorage is missing or blocked. */
export function createMemoryStorage(): StorageLike {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
    removeItem: (key) => {
      values.delete(key);
    },
  };
}

/** localStorage when it is reachable, otherwise an in-memory storage. */
export function getDefaultStorage(): StorageLike {
  try {
    const candidate = (globalThis as { localStorage?: StorageLike }).localStorage;
    if (candidate !== undefined) return candidate;
  } catch {
    // Accessing localStorage can throw (blocked cookies).
  }
  return createMemoryStorage();
}
