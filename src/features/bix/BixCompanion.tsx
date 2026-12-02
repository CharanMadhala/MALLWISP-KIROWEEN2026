import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router';

import { useSession } from '../../app/session-store';
import { useBixHidden } from '../../ui/BixSprite/bix-preference';
import { collectAvoid, screenHasOwnBix } from './avoid';
import { useBixCueValue } from './bix-cue-store';
import { BixCompanionView } from './BixCompanionView';
import { deriveCompanion } from './companion-state';
import { candidateSlots, pickSlot } from './free-space';
import type { Slot } from './free-space';
import { startIdleScheduler } from './idle-scheduler';
import type { IdleAction } from './idle-scheduler';
import { surfaceAt } from './surface';

const PHONE_MAX_WIDTH = 560;
const SIZE_PHONE = 56;
const SIZE_DEFAULT = 88;
const BUBBLE_MS = 4000;
const GLIDE_MS = 400;
const RECHECK_MS = 120;

function reducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Site-wide Bix companion (decision 0026). Follows app state, sits in a free corner or edge spot, never takes pointer
 * events, yields to a screen's own Bix, hides when no spot is free, and is static under reduced motion.
 */
export function BixCompanion() {
  const hidden = useBixHidden();
  if (hidden || typeof document === 'undefined') return null;
  return createPortal(<Placed />, document.body);
}

function Placed() {
  const { pathname } = useLocation();
  const paused = useSession((state) => state.paused);
  const cue = useBixCueValue();
  const companion = deriveCompanion({ pathname, paused, cue });

  const rootRef = useRef<HTMLDivElement>(null);
  const figureRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<Slot | null>(null);
  const positionRef = useRef<{ x: number; y: number } | null>(null);
  const [placed, setPlaced] = useState(false);
  const [side, setSide] = useState<'left' | 'right'>('right');
  const [size, setSize] = useState(SIZE_DEFAULT);
  const [surface, setSurface] = useState<'light' | 'night'>('light');
  const [yielded, setYielded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [showBubble, setShowBubble] = useState(false);
  const [look, setLook] = useState(false);
  const [reduced] = useState(reducedMotion);

  // Bubble on a state change only, never on first render.
  const previousState = useRef(companion.state);
  useEffect(() => {
    if (previousState.current === companion.state) return;
    previousState.current = companion.state;
    setShowBubble(true);
    const timer = setTimeout(() => {
      setShowBubble(false);
    }, BUBBLE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [companion.state]);

  const place = useCallback(
    (options: { glide?: boolean; exclude?: string } = {}) => {
      const root = rootRef.current;
      if (root === null) return;
      const viewport = { width: document.documentElement.clientWidth, height: window.innerHeight };
      const phone = viewport.width <= PHONE_MAX_WIDTH;
      setSize(phone ? SIZE_PHONE : SIZE_DEFAULT);
      const box = { width: root.offsetWidth, height: root.offsetHeight };
      const avoid = collectAvoid(root, viewport);
      const candidates = candidateSlots(viewport, box, phone).filter((slot) => slot.id !== options.exclude);
      const slot = pickSlot(candidates, avoid, options.exclude === undefined ? slotRef.current?.id : undefined);
      slotRef.current = slot;
      if (slot === null) {
        setPlaced(false);
        return;
      }
      const next = { x: Math.round(slot.rect.x), y: Math.round(slot.rect.y) };
      const from = positionRef.current;
      positionRef.current = next;
      const transform = `translate(${String(next.x)}px, ${String(next.y)}px)`;
      root.style.transform = transform;
      if (options.glide === true && !reduced && from !== null && (from.x !== next.x || from.y !== next.y)) {
        root.animate([{ transform: `translate(${String(from.x)}px, ${String(from.y)}px)` }, { transform }], { duration: GLIDE_MS, easing: 'ease-in-out' });
      }
      setSide(slot.id.includes('right') ? 'right' : 'left');
      setPlaced(true);
      setSurface(surfaceAt(slot.rect.x + slot.rect.width / 2, slot.rect.y + slot.rect.height / 2, root));
    },
    [reduced],
  );

  // Yield rule: look for a screen's own Bix on route change and when the page changes.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = () => {
      setYielded(screenHasOwnBix());
    };
    const later = () => {
      clearTimeout(timer);
      timer = setTimeout(check, RECHECK_MS);
    };
    later();
    const observer = new MutationObserver(later);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [pathname]);

  const active = !yielded && !failed;

  // Re-place on route change, state change (the bubble changes the footprint), resize, scroll and layout change.
  useLayoutEffect(() => {
    if (!active) return;
    place();
  }, [active, place, pathname, companion.state, companion.expression, showBubble, size]);

  useEffect(() => {
    if (!active) return;
    let frame = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        place();
      });
    };
    const later = (records: MutationRecord[]) => {
      const root = rootRef.current;
      if (root !== null && records.every((record) => root.contains(record.target))) return;
      clearTimeout(timer);
      timer = setTimeout(schedule, RECHECK_MS);
    };
    const observer = new MutationObserver(later);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'open', 'aria-expanded'] });
    // The sprite file loads after the first placement; re-place when the companion's own size changes.
    const sizeObserver = new ResizeObserver(schedule);
    if (rootRef.current !== null) sizeObserver.observe(rootRef.current);
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', schedule, { passive: true, capture: true });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      observer.disconnect();
      sizeObserver.disconnect();
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scroll', schedule, true);
    };
  }, [active, place]);

  // Idle free will: bob, tilt, glide, look around. Never under reduced motion.
  useEffect(() => {
    if (!active || reduced) return;
    let lookTimer: ReturnType<typeof setTimeout> | undefined;
    const run = (action: IdleAction) => {
      const figure = figureRef.current;
      if (figure === null) return;
      if (action === 'bob') {
        figure.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-6px)' }, { transform: 'translateY(0)' }], { duration: 1600, easing: 'ease-in-out' });
      } else if (action === 'tilt') {
        figure.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-6deg)' }, { transform: 'rotate(5deg)' }, { transform: 'rotate(0deg)' }], { duration: 1800, easing: 'ease-in-out' });
      } else if (action === 'glide') {
        place({ glide: true, exclude: slotRef.current?.id });
      } else {
        figure.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-9deg)' }, { transform: 'rotate(0deg)' }], { duration: 1800, easing: 'ease-in-out' });
        setLook(true);
        lookTimer = setTimeout(() => {
          setLook(false);
        }, 1800);
      }
    };
    const stop = startIdleScheduler({
      random: Math.random,
      clock: { set: (callback, ms) => setTimeout(callback, ms), clear: (handle) => { clearTimeout(handle as ReturnType<typeof setTimeout>); } },
      onAction: run,
    });
    return () => {
      stop();
      if (lookTimer !== undefined) clearTimeout(lookTimer);
    };
  }, [active, reduced, place]);

  // The floor transition moves Bix vertically in front of the lift door, once, when the expression starts.
  useEffect(() => {
    if (!active || reduced || companion.expression !== 'floor-transition') return;
    figureRef.current?.animate([{ transform: 'translateY(8px)' }, { transform: 'translateY(-8px)' }, { transform: 'translateY(0)' }], { duration: 1600, easing: 'ease-in-out', iterations: 2 });
  }, [active, reduced, companion.expression]);

  if (!active) return null;
  const shown = look && companion.expression === 'none' ? { ...companion, expression: 'curious' as const } : companion;
  return (
    <BixCompanionView
      ref={rootRef}
      figureRef={figureRef}
      companion={shown}
      size={size}
      surface={surface}
      showBubble={showBubble}
      placed={placed}
      side={side}
      motion={reduced ? 'static' : 'live'}
      onSpriteError={() => {
        setFailed(true);
      }}
    />
  );
}

