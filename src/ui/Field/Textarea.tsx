import type { ComponentPropsWithoutRef } from 'react';

import { cx } from '../cx';
import styles from './Field.module.css';

export function Textarea({ className, ...rest }: ComponentPropsWithoutRef<'textarea'>) {
  return <textarea {...rest} className={cx(styles.textarea, className)} />;
}
