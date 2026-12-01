import type { ComponentPropsWithoutRef } from 'react';

import { cx } from '../cx';
import styles from './Field.module.css';

interface InputProps extends ComponentPropsWithoutRef<'input'> {
  invalid?: boolean;
}

export function Input({ invalid = false, className, ...rest }: InputProps) {
  return (
    <input
      {...rest}
      className={cx(styles.input, className)}
      aria-invalid={invalid ? true : rest['aria-invalid']}
    />
  );
}
