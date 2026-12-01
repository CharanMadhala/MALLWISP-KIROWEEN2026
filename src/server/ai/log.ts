/**
 * Privacy-safe logging for the AI layer. Only the allow-listed fields below can reach the
 * log. Keys, user text and provider responses never do, even if a caller passes them.
 */
export interface AiLogEvent {
  event: string;
  code?: string;
  schema?: string;
  promptVersion?: string;
  provider?: string;
  attempt?: number;
  ms?: number;
  kind?: string;
  count?: number;
}

const ALLOWED = [
  'event',
  'code',
  'schema',
  'promptVersion',
  'provider',
  'attempt',
  'ms',
  'kind',
  'count',
] as const;

const MAX_STRING = 64;

export function logAi(event: AiLogEvent): void {
  const source = event as unknown as Record<string, unknown>;
  const safe: Record<string, string | number> = {};
  for (const key of ALLOWED) {
    const value = source[key];
    if (typeof value === 'string') safe[key] = value.replace(/\p{Cc}/gu, ' ').slice(0, MAX_STRING);
    else if (typeof value === 'number' && Number.isFinite(value)) safe[key] = value;
  }
  const line = JSON.stringify({ scope: 'mallwisp-ai', ...safe });
  if (safe['code'] === undefined) console.info(line);
  else console.warn(line);
}
