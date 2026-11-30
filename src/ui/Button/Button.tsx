import type { ComponentPropsWithoutRef, MouseEvent, ReactNode } from 'react';

import { cx } from '../cx';
import styles from './Button.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'default' | 'lg';

export interface ButtonProps extends Omit<ComponentPropsWithoutRef<'button'>, 'disabled'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  iconOnly?: boolean;
  selected?: boolean;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
  /** Native disabled: out of the tab order, ignores activation. */
  disabled?: boolean;
  /** Blocked action: stays focusable with aria-disabled and ignores activation (decision: D4). */
  blocked?: boolean;
}

export function Button({
  variant = 'secondary',
  size = 'default',
  block = false,
  iconOnly = false,
  selected = false,
  leadingIcon,
  trailingIcon,
  disabled = false,
  blocked = false,
  className,
  type = 'button',
  onClick,
  children,
  ...rest
}: ButtonProps) {
  if (
    import.meta.env.DEV &&
    iconOnly &&
    rest['aria-label'] === undefined &&
    rest['aria-labelledby'] === undefined
  ) {
    console.error('Button: an icon-only button needs an aria-label.');
  }

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (blocked) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  }

  return (
    <button
      {...rest}
      type={type}
      className={cx(
        styles.btn,
        variant === 'primary' && styles.primary,
        variant === 'ghost' && styles.ghost,
        size === 'sm' && styles.sm,
        size === 'lg' && styles.lg,
        block && styles.block,
        iconOnly && styles.iconOnly,
        selected && styles.selected,
        className,
      )}
      disabled={disabled}
      aria-disabled={blocked ? true : undefined}
      onClick={handleClick}
    >
      <span className={styles.face}>
        {leadingIcon}
        {children}
        {trailingIcon}
      </span>
    </button>
  );
}
