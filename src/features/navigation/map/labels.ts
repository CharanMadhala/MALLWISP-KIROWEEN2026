// Pure label helpers. Text fitting and "which labels show at this zoom".
export const MAX_LABEL_CHARS = 18;
export const MIN_LABEL_SCREEN_PX = 9;

export function truncateLabel(name: string, max: number = MAX_LABEL_CHARS): string {
  const clean = name.trim().replace(/\s+/g, ' ');
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max).trimEnd()}…`;
}

/** Height in screen pixels of something `worldHeightM` tall at `distanceM` from a perspective camera. */
export function screenHeightPx(worldHeightM: number, distanceM: number, fovDeg: number, viewportHeightPx: number): number {
  const visible = 2 * distanceM * Math.tan((fovDeg * Math.PI) / 360);
  return (worldHeightM / visible) * viewportHeightPx;
}

export function labelReadable(screenPx: number): boolean {
  return screenPx >= MIN_LABEL_SCREEN_PX;
}

export type LabelScope = 'all' | 'selected-only' | 'none';

/** Far away only destination labels show; further still none. Distances are relative to the fit distance. */
export function labelScope(distance: number, fitDistance: number): LabelScope {
  const ratio = distance / fitDistance;
  if (ratio > 1.6) return 'none';
  if (ratio > 1.25) return 'selected-only';
  return 'all';
}
