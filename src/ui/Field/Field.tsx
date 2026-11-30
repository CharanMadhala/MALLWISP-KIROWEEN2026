import { Children, cloneElement, isValidElement } from 'react';
import type { ReactElement } from 'react';

import { Icon } from '../Icon/Icon';
import { TriangleAlert } from '../icons';
import styles from './Field.module.css';

interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  /** The id given to the control. The label, hint and error are linked to it. */
  htmlFor: string;
  /** One control: Input, SearchField or Textarea. Field passes it `id`, `aria-invalid` and `aria-describedby`. */
  children: ReactElement;
}

export function Field({ label, hint, error, htmlFor, children }: FieldProps) {
  const hintId = `${htmlFor}-hint`;
  const errorId = `${htmlFor}-error`;
  const describedBy = error !== undefined ? errorId : hint !== undefined ? hintId : undefined;
  const control = Children.only(children);
  const wired = isValidElement(control)
    ? cloneElement(control as ReactElement<Record<string, unknown>>, {
        id: htmlFor,
        'aria-invalid': error !== undefined ? true : undefined,
        'aria-describedby': describedBy,
      })
    : control;

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={htmlFor}>
        {label}
      </label>
      {wired}
      {error !== undefined ? (
        <span className={styles.hintError} id={errorId}>
          <Icon icon={TriangleAlert} />
          {error}
        </span>
      ) : hint !== undefined ? (
        <span className={styles.hint} id={hintId}>
          {hint}
        </span>
      ) : null}
    </div>
  );
}
