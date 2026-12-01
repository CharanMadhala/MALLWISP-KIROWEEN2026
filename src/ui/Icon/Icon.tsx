import type { LucideIcon } from 'lucide-react';

import { cx } from '../cx';
import styles from './Icon.module.css';

interface IconProps {
  icon: LucideIcon;
  /** Accessible name. Leave out for a decorative icon, which is hidden from assistive technology. */
  label?: string;
  className?: string;
}

export function Icon({ icon: Glyph, label, className }: IconProps) {
  return (
    <Glyph
      className={cx(styles.icon, className)}
      strokeWidth={2}
      aria-hidden={label === undefined ? 'true' : undefined}
      aria-label={label}
      role={label === undefined ? undefined : 'img'}
    />
  );
}
