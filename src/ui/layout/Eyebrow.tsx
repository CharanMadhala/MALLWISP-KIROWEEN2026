import type { ReactNode } from 'react';
import { cx } from '../cx';
import styles from './layout.module.css';

interface EyebrowProps {
  /** Three words or fewer. */
  children: string;
  variant?: 'plain' | 'chip';
  /** Decorative icon before the text. */
  icon?: ReactNode;
}

export function Eyebrow({ children, variant = 'plain', icon }: EyebrowProps) {
  return (
    <span className={cx(styles.eyebrow, variant === 'chip' && styles.eyebrowChip)}>
      {icon}
      {children}
    </span>
  );
}
