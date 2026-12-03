import type { ReactNode } from 'react';
import styles from './HoverHint.module.css';

interface HoverHintProps {
  /** Short text, for example "Move up one stop". */
  text: string;
  /** One control, usually an icon-only button that already has its own aria-label. */
  children: ReactNode;
}

/**
 * A small bubble above an icon button on hover and keyboard focus (S12), in the tooltip style of
 * `design-system-components.md` section 11. It only repeats the button's accessible name, so it is hidden from
 * assistive technology. Touch screens have no hover: screens show a written legend there instead.
 */
export function HoverHint({ text, children }: HoverHintProps) {
  return (
    <span className={styles.hint}>
      {children}
      <span className={styles.bubble} aria-hidden="true">
        <span className={styles.face}>{text}</span>
      </span>
    </span>
  );
}
