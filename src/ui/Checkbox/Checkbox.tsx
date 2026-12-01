import type { ComponentPropsWithoutRef } from 'react';

import { cx } from '../cx';
import styles from './Checkbox.module.css';

interface CheckboxProps extends Omit<ComponentPropsWithoutRef<'input'>, 'type'> {
  label: string;
}

export function Checkbox({ label, className, ...rest }: CheckboxProps) {
  return (
    <label className={cx(styles.check, className)}>
      <input {...rest} className={styles.input} type="checkbox" />
      <span className={styles.box} aria-hidden="true" />
      {label}
    </label>
  );
}
