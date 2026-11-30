import { useEffect, useId, useRef, useState } from 'react';
import type { FocusEvent, PointerEvent, ReactNode } from 'react';

import { cx } from '../cx';
import { Icon } from '../Icon/Icon';
import { Info } from '../icons';
import styles from './Tooltip.module.css';

interface TooltipProps {
  /** Text of the trigger button. */
  label: string;
  /** Content of the bubble. */
  children: ReactNode;
}

export function Tooltip({ label, children }: TooltipProps) {
  const bubbleId = useId();
  const rootRef = useRef<HTMLSpanElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pinned, setPinned] = useState(false);
  const open = hovered || focused || pinned;

  useEffect(() => {
    if (!open) return;
    function close() {
      setHovered(false);
      setFocused(false);
      setPinned(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      close();
      triggerRef.current?.focus();
    }
    function onPointerDown(event: globalThis.PointerEvent) {
      if (event.target instanceof Node && rootRef.current?.contains(event.target)) return;
      close();
    }
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  function onPointerEnter(event: PointerEvent) {
    if (event.pointerType === 'mouse') setHovered(true);
  }

  function onPointerLeave(event: PointerEvent) {
    if (event.pointerType === 'mouse') setHovered(false);
  }

  function onFocus(event: FocusEvent<HTMLButtonElement>) {
    // Only keyboard focus opens the bubble. A tap focuses the button too, and the tap toggle handles that case.
    setFocused(event.currentTarget.matches(':focus-visible'));
  }

  return (
    <span
      ref={rootRef}
      className={styles.tip}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      <button
        ref={triggerRef}
        className={styles.trigger}
        type="button"
        aria-describedby={bubbleId}
        onFocus={onFocus}
        onBlur={() => setFocused(false)}
        onClick={() => setPinned((value) => !value)}
      >
        <Icon icon={Info} />
        {label}
      </button>
      <span className={cx(styles.bubble, open && styles.open)} role="tooltip" id={bubbleId}>
        <span className={styles.face}>{children}</span>
      </span>
    </span>
  );
}
