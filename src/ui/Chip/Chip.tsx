import type { ComponentPropsWithoutRef, ReactNode } from 'react';

import { cx } from '../cx';
import { Icon } from '../Icon/Icon';
import { Check } from '../icons';
import styles from './Chip.module.css';

interface ChipProps extends Omit<ComponentPropsWithoutRef<'button'>, 'type'> {
  pressed: boolean;
  /** Optional leading icon, shown before the label. */
  icon?: ReactNode;
}

export function Chip({ pressed, icon, className, children, ...rest }: ChipProps) {
  return (
    <button {...rest} type="button" className={cx(styles.chip, className)} aria-pressed={pressed}>
      {pressed ? <Icon icon={Check} /> : null}
      {icon}
      {children}
    </button>
  );
}
