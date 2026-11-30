import type { ReactNode } from 'react';

import { cx } from '../cx';
import styles from './Badge.module.css';

type BadgeVariant = 'default' | 'accent' | 'dot' | 'warning' | 'ok';

interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
}

export function Badge({ variant = 'default', children }: BadgeProps) {
  return (
    <span
      className={cx(
        styles.badge,
        variant === 'accent' && styles.accent,
        variant === 'dot' && styles.dot,
        variant === 'warning' && styles.warning,
        variant === 'ok' && styles.ok,
      )}
    >
      {children}
    </span>
  );
}
