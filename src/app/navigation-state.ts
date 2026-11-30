/** Location state set by in-app forward moves and Start over so the pause prompt is not shown. */
export const SKIP_PAUSE_STATE = { skipPause: true } as const;

export function hasSkipPause(state: unknown): boolean {
  return typeof state === 'object' && state !== null && (state as { skipPause?: unknown }).skipPause === true;
}
