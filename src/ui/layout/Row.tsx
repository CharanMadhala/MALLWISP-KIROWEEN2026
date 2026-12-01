import type { ReactNode } from 'react';

import { cx } from '../cx';
import styles from './layout.module.css';

interface RowProps {
  between?: boolean;
  children: ReactNode;
}

export function Row({ between = false, children }: RowProps) {
  return <div className={cx(styles.row, between && styles.between)}>{children}</div>;
}
