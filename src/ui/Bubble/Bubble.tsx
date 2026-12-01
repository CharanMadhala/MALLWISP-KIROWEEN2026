import type { ReactNode } from 'react';
import styles from './Bubble.module.css';

/** Bix's speech bubble (bix.md section 7): outlined, hard offset shadow, about ten words, beside controls and never over them. */
export function Bubble({ children }: { children: ReactNode }) {
  return <div className={styles.bubble}>{children}</div>;
}
