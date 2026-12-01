import type { ReactNode } from 'react';

import { cx } from '../cx';
import styles from './Notice.module.css';

type NoticeVariant = 'info' | 'warning' | 'error' | 'success';

interface NoticeProps {
  variant: NoticeVariant;
  /** Required, so the variant is never shown by colour alone. Decorative, hidden from assistive technology. */
  icon: ReactNode;
  title?: string;
  children: ReactNode;
}

export function Notice({ variant, icon, title, children }: NoticeProps) {
  return (
    <div
      className={cx(
        styles.notice,
        variant === 'info' && styles.info,
        variant === 'warning' && styles.warning,
        variant === 'error' && styles.error,
        variant === 'success' && styles.success,
      )}
      role={variant === 'error' ? 'alert' : 'status'}
    >
      {icon}
      <div>
        {title !== undefined ? <p className={styles.title}>{title}</p> : null}
        <p className={styles.message}>{children}</p>
      </div>
    </div>
  );
}
