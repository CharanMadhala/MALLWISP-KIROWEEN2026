export const MAX_TAP_LABEL_M = 15;

interface Named {
  name: string;
  floor: string;
  x: number;
  y: number;
}

/** The name of the closest place on the floor, or undefined when none is within 15 m (a farther name would mislead). */
export function nearestName(places: readonly Named[], floor: string, x: number, y: number): string | undefined {
  let best: { name: string; d: number } | undefined;
  for (const place of places) {
    if (place.floor !== floor) continue;
    const d = Math.hypot(place.x - x, place.y - y);
    if (best === undefined || d < best.d) best = { name: place.name, d };
  }
  return best !== undefined && best.d <= MAX_TAP_LABEL_M ? best.name : undefined;
}
