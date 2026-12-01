import type { ReactNode } from 'react';

import { cx } from '../cx';
import styles from './layout.module.css';

interface NightScopeProps {
  className?: string;
  children: ReactNode;
}

/** A midnight panel. Its `data-night` attribute applies the night token overrides to everything inside. */
export function NightScope({ className, children }: NightScopeProps) {
  return (
    <div className={cx(styles.night, className)} data-night="">
      {children}
    </div>
  );
}
