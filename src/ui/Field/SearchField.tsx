import type { ComponentPropsWithoutRef } from 'react';

import { cx } from '../cx';
import { Icon } from '../Icon/Icon';
import { Search } from '../icons';
import styles from './Field.module.css';

interface SearchFieldProps extends ComponentPropsWithoutRef<'input'> {
  /** Optional trailing keyboard hint, for example "Ctrl K". */
  kbdHint?: string;
}

export function SearchField({ kbdHint, className, ...rest }: SearchFieldProps) {
  return (
    <span className={styles.shell}>
      <Icon icon={Search} className={styles.shellIcon} />
      <input {...rest} type="search" className={cx(styles.input, className)} />
      {kbdHint !== undefined ? <span className={styles.kbd}>{kbdHint}</span> : null}
    </span>
  );
}
