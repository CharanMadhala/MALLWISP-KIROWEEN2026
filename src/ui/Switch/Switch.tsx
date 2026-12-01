import type { ComponentPropsWithoutRef } from 'react';

import { cx } from '../cx';
import styles from './Switch.module.css';

interface SwitchProps extends Omit<ComponentPropsWithoutRef<'input'>, 'type'> {
  label: string;
}

export function Switch({ label, className, ...rest }: SwitchProps) {
  return (
    <label className={cx(styles.switch, className)}>
      <input {...rest} className={styles.input} type="checkbox" role="switch" />
      <span className={styles.track} aria-hidden="true">
        <span className={styles.thumb} />
      </span>
      {label}
    </label>
  );
}
