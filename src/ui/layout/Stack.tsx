import type { ReactNode } from 'react';

import { cx } from '../cx';
import styles from './layout.module.css';

interface StackProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  children: ReactNode;
}

export function Stack({ size = 'md', children }: StackProps) {
  return (
    <div
      className={cx(
        styles.stack,
        size === 'sm' && styles.stackSm,
        size === 'lg' && styles.stackLg,
        size === 'xl' && styles.stackXl,
      )}
    >
      {children}
    </div>
  );
}
