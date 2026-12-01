import type { AiError } from './types';

export type FetchLike = (input: string, init: RequestInit) => Promise<Response>;

export type JsonResult = { ok: true; json: unknown } | { ok: false; error: AiError };

/** Maps an HTTP status to an AI error. Messages are generic and never contain URLs or keys. */
export function statusToError(status: number): AiError {
  if (status === 429) return { code: 'rate_limited', message: 'The AI provider is rate limited' };
  if (status === 401 || status === 403) return { code: 'config', message: 'The AI provider rejected the credentials' };
  if (status === 408 || status === 504) return { code: 'timeout', message: 'The AI provider timed out' };
  return { code: 'unavailable', message: `The AI provider returned status ${status}` };
}

/**
 * POSTs JSON with an AbortController timeout that covers the whole exchange, including
 * reading the body. An optional outer signal (client disconnect) also aborts the request.
 */
export async function postJson(
  fetchImpl: FetchLike,
  url: string,
  headers: Readonly<Record<string, string>>,
  body: unknown,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<JsonResult> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const onOuterAbort = (): void => controller.abort();
  signal?.addEventListener('abort', onOuterAbort, { once: true });
  try {
    const response = await fetchImpl(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!response.ok) return { ok: false, error: statusToError(response.status) };
    const text = await response.text();
    try {
      return { ok: true, json: JSON.parse(text) as unknown };
    } catch {
      return { ok: false, error: { code: 'invalid_output', message: 'The AI provider returned malformed JSON' } };
    }
  } catch {
    if (timedOut) return { ok: false, error: { code: 'timeout', message: 'The AI provider timed out' } };
    if (signal?.aborted === true) return { ok: false, error: { code: 'unavailable', message: 'The request was cancelled' } };
    return { ok: false, error: { code: 'unavailable', message: 'The AI provider could not be reached' } };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onOuterAbort);
  }
}
