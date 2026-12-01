// Capability check and the automatic renderer decision (requirements 7.3 and 8.1).
// Every function takes its environment as an argument so unit tests can stub it.

export type CapabilityResult = { ok: true } | { ok: false; reason: 'no-webgl2' | 'context-lost' };

interface ContextProbe {
  isContextLost?: () => boolean;
}

/** Asks a canvas for a WebGL2 context. `createCanvas` returns null when there is no DOM. */
export function checkWebGl2(createCanvas: () => { getContext: (id: string) => unknown } | null): CapabilityResult {
  let context: unknown;
  try {
    context = createCanvas()?.getContext('webgl2') ?? null;
  } catch {
    context = null;
  }
  if (context === null || context === undefined) return { ok: false, reason: 'no-webgl2' };
  const probe = context as ContextProbe;
  if (typeof probe.isContextLost === 'function' && probe.isContextLost()) return { ok: false, reason: 'context-lost' };
  return { ok: true };
}

export const FRAME_PROBE_FRAMES = 30;
/** Median frame time above this (below 20 fps) switches to the fallback. */
export const FRAME_PROBE_LIMIT_MS = 50;

export function median(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? (sorted[mid] ?? 0) : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}

/** Median frame time of the warm frames. `sampler` returns the duration of each rendered frame in ms. */
export function probeFrameTime(sampler: () => number[]): number {
  return median(sampler());
}

export type RendererChoice = 'webgl' | 'fallback';

export function decideRenderer(capability: CapabilityResult, medianFrameMs?: number): RendererChoice {
  if (!capability.ok) return 'fallback';
  if (medianFrameMs !== undefined && medianFrameMs > FRAME_PROBE_LIMIT_MS) return 'fallback';
  return 'webgl';
}
