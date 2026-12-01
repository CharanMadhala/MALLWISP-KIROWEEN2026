import type { AiErrorCode } from '../ai/types';

export type ApiErrorCode = AiErrorCode | 'bad_request' | 'payload_too_large' | 'method_not_allowed';

const STATUS: Record<ApiErrorCode, number> = {
  bad_request: 400,
  method_not_allowed: 405,
  payload_too_large: 413,
  blocked: 422,
  rate_limited: 429,
  invalid_output: 502,
  unavailable: 503,
  config: 503,
  timeout: 504,
};

const HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };

export function ok(data: unknown): Response {
  return new Response(JSON.stringify({ ok: true, data }), { status: 200, headers: HEADERS });
}

export function fail(code: ApiErrorCode, message: string, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify({ ok: false, error: { code, message } }), {
    status: STATUS[code],
    headers: { ...HEADERS, ...extraHeaders },
  });
}

export type BodyResult = { ok: true; json: unknown } | { ok: false; response: Response };

export const MAX_BODY_BYTES = 8192;

/** Reads a JSON body without ever buffering more than `maxBytes` (the stream is cancelled). */
export async function readJsonBody(request: Request, maxBytes = MAX_BODY_BYTES): Promise<BodyResult> {
  const tooLarge = (): BodyResult => ({ ok: false, response: fail('payload_too_large', 'The request is too large') });
  const declared = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(declared) && declared > maxBytes) return tooLarge();
  if (request.body === null) return { ok: false, response: fail('bad_request', 'A JSON body is required') };

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      return tooLarge();
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return { ok: true, json: JSON.parse(new TextDecoder().decode(bytes)) as unknown };
  } catch {
    return { ok: false, response: fail('bad_request', 'The body is not valid JSON') };
  }
}

/** Client key for the rate limiter. Netlify sets the connection IP header; fall back to a shared key. */
export function clientKey(request: Request): string {
  const netlify = request.headers.get('x-nf-client-connection-ip');
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return (netlify ?? forwarded ?? 'unknown').slice(0, 64);
}
