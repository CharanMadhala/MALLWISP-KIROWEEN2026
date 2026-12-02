import type { Rect } from './free-space';

const INTERACTIVE =
  "a[href], button, input, select, textarea, summary, [role='button'], [role='switch'], [role='tab'], [tabindex]:not([tabindex='-1']), [data-bix-avoid], canvas";

function visible(element: Element): boolean {
  const target = element as Element & { checkVisibility?: (options?: object) => boolean };
  return typeof target.checkVisibility === 'function' ? target.checkVisibility({ visibilityProperty: true }) : true;
}

function toRect(box: DOMRect): Rect {
  return { x: box.left, y: box.top, width: box.width, height: box.height };
}

/**
 * Boxes the companion must not touch: every visible interactive element, every visible fixed or sticky element (the
 * header and the sticky bars) and the map canvas. Only boxes that reach the viewport are kept. DOM only.
 */
export function collectAvoid(ignore: Element | null, viewport: { width: number; height: number }): Rect[] {
  const found = new Set<Element>(document.querySelectorAll(INTERACTIVE));
  for (const element of document.body.querySelectorAll('*')) {
    const position = getComputedStyle(element).position;
    if (position === 'fixed' || position === 'sticky') found.add(element);
  }
  const result: Rect[] = [];
  for (const element of found) {
    if (ignore !== null && ignore.contains(element)) continue;
    const box = element.getBoundingClientRect();
    if (box.width <= 0 || box.height <= 0) continue;
    if (box.right < 0 || box.bottom < 0 || box.left > viewport.width || box.top > viewport.height) continue;
    if (!visible(element)) continue;
    result.push(toRect(box));
  }
  return result;
}

/** True when the screen shows its own Bix sprite (the companion then yields so Bix appears once). DOM only. */
export function screenHasOwnBix(): boolean {
  for (const element of document.querySelectorAll('main [data-bix-sprite]')) {
    if (element.getClientRects().length > 0) return true;
  }
  return false;
}
