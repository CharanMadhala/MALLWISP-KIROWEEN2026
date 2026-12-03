import { useEffect } from 'react';
import type { RefObject } from 'react';

/** Share of an item (or of the viewport, for very tall items) that must be on screen for it to show. */
export const REVEAL_THRESHOLD = 0.5;

/**
 * Whether an item should be shown. Normally at least half of it must be in the viewport. An item taller than twice
 * the viewport can never be half visible, so for it half of the viewport covered is enough.
 */
export function shouldReveal(intersectionRatio: number, itemHeight: number, visibleHeight: number, viewportHeight: number): boolean {
  if (itemHeight > 2 * viewportHeight) return visibleHeight >= REVEAL_THRESHOLD * viewportHeight;
  return intersectionRatio >= REVEAL_THRESHOLD;
}

/** True when the reveal should run at all: motion allowed and IntersectionObserver available. */
export function revealSupported(win: Pick<Window, 'matchMedia'> & { IntersectionObserver?: unknown }): boolean {
  if (typeof win.IntersectionObserver !== 'function') return false;
  return !win.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Screen 8 (S11): every `[data-reveal]` element inside the container fades and slides in when at least half of it is
 * on screen, and fades out below that, each time. It only sets `data-visible`; CSS does the motion. Under reduced
 * motion or without IntersectionObserver nothing is set, so everything stays visible. Content is never hidden from
 * assistive technology, and CSS shows a focused item at once.
 */
export function useRevealOnScroll(container: RefObject<HTMLElement | null>, rescanKey: unknown): void {
  useEffect(() => {
    const root = container.current;
    if (root === null || !revealSupported(window)) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const visible = shouldReveal(entry.intersectionRatio, entry.boundingClientRect.height, entry.intersectionRect.height, window.innerHeight);
          (entry.target as HTMLElement).dataset['visible'] = visible ? 'true' : 'false';
        }
      },
      { threshold: [0, 0.25, REVEAL_THRESHOLD, 0.75, 1] },
    );
    const items = root.querySelectorAll<HTMLElement>('[data-reveal]');
    items.forEach((item) => {
      observer.observe(item);
    });
    return () => {
      observer.disconnect();
      items.forEach((item) => {
        delete item.dataset['visible'];
      });
    };
  }, [container, rescanKey]);
}
