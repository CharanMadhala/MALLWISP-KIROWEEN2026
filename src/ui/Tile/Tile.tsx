import type { ReactNode } from 'react';

import { cx } from '../cx';
import styles from './Tile.module.css';

type TileVariant = 'default' | 'accent' | 'inverse';

interface TileProps {
  label: string;
  /** Icon shown in the outlined icon chip. Decorative. */
  icon?: ReactNode;
  value: ReactNode;
  valueSize?: 'default' | 'welcome';
  caption?: string;
  variant?: TileVariant;
}

export function Tile({ label, icon, value, valueSize = 'default', caption, variant = 'default' }: TileProps) {
  return (
    <div
      className={cx(styles.tile, variant === 'accent' && styles.accent, variant === 'inverse' && styles.inverse)}
    >
      <div className={styles.face}>
        <div className={styles.head}>
          <span className={styles.label}>{label}</span>
          {icon !== undefined ? <span className={styles.icon}>{icon}</span> : null}
        </div>
        <span className={cx(styles.value, valueSize === 'welcome' && styles.valueWelcome)}>{value}</span>
        {caption !== undefined ? <span className={styles.caption}>{caption}</span> : null}
      </div>
    </div>
  );
}
