import type { ShoppingItem } from '../../domain/shopping/types';
import type { AssistantFailure, AssistantService, ClarifyOutcome, ExtractOutcome } from './assistant-service';
import { envelopeSchema, mapClarification, mapExtraction } from './map-extraction';

export const EXTRACT_ENDPOINT = '/.netlify/functions/extract';
/** Client cut-off: longer than one 8 s provider call, because an own-key failure plus a Gateway answer can take 8 to 10 s (S12). */
export const REQUEST_TIMEOUT_MS = 12000;

type FetchFn = (input: string, init: RequestInit) => Promise<Response>;

interface HttpServiceOptions {
  fetchFn: FetchFn;
  sessionId: string;
  endpoint?: string;
  timeoutMs?: number;
}

const FAILURE_BY_CODE: Record<string, AssistantFailure> = {
  rate_limited: 'rate_limited',
  timeout: 'timeout',
  blocked: 'blocked',
  bad_request: 'bad_request',
  payload_too_large: 'bad_request',
  invalid_output: 'invalid',
};

type CallResult = { ok: true; data: unknown } | { ok: false; reason: AssistantFailure };

/** Calls the extract endpoint. Every failure becomes a typed reason; nothing here throws. */
export function createHttpAssistantService(options: HttpServiceOptions): AssistantService {
  const endpoint = options.endpoint ?? EXTRACT_ENDPOINT;
  const timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS;

  async function call(body: unknown): Promise<CallResult> {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort();
    }, timeoutMs);
    try {
      const response = await options.fetchFn(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      let json: unknown;
      try {
        json = await response.json();
      } catch {
        return { ok: false, reason: 'unavailable' };
      }
      const envelope = envelopeSchema.safeParse(json);
      if (!envelope.success) return { ok: false, reason: 'unavailable' };
      if (!envelope.data.ok) {
        return { ok: false, reason: FAILURE_BY_CODE[envelope.data.error.code] ?? 'unavailable' };
      }
      return { ok: true, data: envelope.data.data };
    } catch {
      return { ok: false, reason: controller.signal.aborted ? 'timeout' : 'unavailable' };
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    async extract(text: string): Promise<ExtractOutcome> {
      const result = await call({ kind: 'extract', sessionId: options.sessionId, text });
      if (!result.ok) return result;
      const mapped = mapExtraction(result.data);
      return mapped === undefined ? { ok: false, reason: 'invalid' } : { ok: true, ...mapped };
    },
    async clarify(item: ShoppingItem, answer: string): Promise<ClarifyOutcome> {
      const result = await call({
        kind: 'clarify',
        sessionId: options.sessionId,
        itemKey: item.id,
        itemText: item.name,
        answer,
      });
      if (!result.ok) return result;
      const mapped = mapClarification(result.data, item.id);
      return mapped === undefined ? { ok: false, reason: 'invalid' } : { ok: true, ...mapped };
    },
  };
}

const SESSION_ID_KEY = 'mallwisp.assistant-session';

/** A random id. crypto.randomUUID exists only in secure contexts (HTTPS or localhost), so on plain HTTP, such as a phone reaching a dev server over the LAN, fall back to getRandomValues, which works everywhere. */
export function createRandomId(cryptoApi: Pick<Crypto, 'getRandomValues'> & { randomUUID?: () => string } = globalThis.crypto): string {
  if (typeof cryptoApi.randomUUID === 'function') return cryptoApi.randomUUID();
  const bytes = cryptoApi.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** A random id for the server's per-session AI budget. Kept in sessionStorage so it is stable per tab and never persisted. */
export function getAssistantSessionId(): string {
  try {
    const existing = globalThis.sessionStorage.getItem(SESSION_ID_KEY);
    if (existing !== null && /^[A-Za-z0-9_-]{8,64}$/.test(existing)) return existing;
    const created = createRandomId();
    globalThis.sessionStorage.setItem(SESSION_ID_KEY, created);
    return created;
  } catch {
    return createRandomId();
  }
}

/** The service the app uses: the real endpoint through the browser's fetch. */
export function createBrowserAssistantService(): AssistantService {
  return createHttpAssistantService({
    fetchFn: (input, init) => globalThis.fetch(input, init),
    sessionId: getAssistantSessionId(),
  });
}
