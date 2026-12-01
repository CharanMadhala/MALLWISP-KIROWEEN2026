import type { ReactNode } from 'react';

import styles from './layout.module.css';

export function Gutter({ children }: { children: ReactNode }) {
  return <div className={styles.gutter}>{children}</div>;
}
