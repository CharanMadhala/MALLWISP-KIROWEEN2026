export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Slot {
  id: string;
  rect: Rect;
}

/** True when the rectangles overlap, with `margin` extra pixels of clearance around `b`. */
export function intersects(a: Rect, b: Rect, margin = 0): boolean {
  return (
    a.x < b.x + b.width + margin && a.x + a.width > b.x - margin && a.y < b.y + b.height + margin && a.y + a.height > b.y - margin
  );
}

/**
 * Spots for the companion, inset from the viewport edge: four corners, then (not on a phone) the middle of the left
 * and right edges. Order is a preference only; `pickSlot` keeps the current spot while it stays free.
 */
export function candidateSlots(
  viewport: { width: number; height: number },
  size: { width: number; height: number },
  isPhone: boolean,
  inset = 8,
): Slot[] {
  const right = viewport.width - size.width - inset;
  const bottom = viewport.height - size.height - inset;
  const middle = Math.round((viewport.height - size.height) / 2);
  const at = (id: string, x: number, y: number): Slot => ({ id, rect: { x, y, width: size.width, height: size.height } });
  const corners = [at('bottom-right', right, bottom), at('bottom-left', inset, bottom), at('top-right', right, inset), at('top-left', inset, inset)];
  return isPhone ? corners : [...corners, at('right-middle', right, middle), at('left-middle', inset, middle)];
}

/** The current slot when it is still free, else the first free candidate, else null (the companion hides). */
export function pickSlot(candidates: readonly Slot[], avoid: readonly Rect[], currentId?: string, margin = 4): Slot | null {
  const free = (slot: Slot) => !avoid.some((rect) => intersects(slot.rect, rect, margin));
  const current = candidates.find((slot) => slot.id === currentId);
  if (current !== undefined && free(current)) return current;
  return candidates.find(free) ?? null;
}
