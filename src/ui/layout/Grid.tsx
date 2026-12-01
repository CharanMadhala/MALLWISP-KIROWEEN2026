import type { ReactNode } from 'react';

import { cx } from '../cx';
import styles from './layout.module.css';

interface GridProps {
  columns: 2 | 3 | 4;
  children: ReactNode;
}

export function Grid({ columns, children }: GridProps) {
  return (
    <div
      className={cx(
        styles.grid,
        columns === 2 && styles.grid2,
        columns === 3 && styles.grid3,
        columns === 4 && styles.grid4,
      )}
    >
      {children}
    </div>
  );
}
