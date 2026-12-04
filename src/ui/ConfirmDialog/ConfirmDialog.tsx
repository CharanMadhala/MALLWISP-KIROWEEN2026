import { useEffect, useId, useRef } from 'react';
import type { KeyboardEvent, MouseEvent, ReactNode, SyntheticEvent } from 'react';

import { Button } from '../Button/Button';
import styles from './ConfirmDialog.module.css';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  /** S12: an optional third action between cancel and confirm, for example "Choose for Formal shirt". */
  extraLabel?: string;
  onExtra?: () => void;
  /** S12: optional content under the message, for example a checklist. */
  children?: ReactNode;
}

/**
 * Modal confirmation on the native dialog element. showModal gives the focus trap and the inert page.
 * Focus starts on the cancel button (the safer action) and returns to the opener on close.
 */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  extraLabel,
  onExtra,
  children,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const messageId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) return;
    if (open && !dialog.open) {
      openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog.showModal();
      dialog.querySelector<HTMLElement>('[data-dialog-cancel]')?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
      const opener = openerRef.current;
      openerRef.current = null;
      if (opener !== null && opener.isConnected) opener.focus();
    }
  }, [open]);

  function handleCancelEvent(event: SyntheticEvent<HTMLDialogElement>) {
    // Esc: keep the dialog open until the parent changes `open`.
    event.preventDefault();
    onCancel();
  }

  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    // A click on the backdrop targets the dialog element itself.
    if (event.target === event.currentTarget) onCancel();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    // Keep Tab inside the dialog instead of leaving for the browser chrome.
    if (event.key !== 'Tab') return;
    const buttons = event.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled])');
    const first = buttons[0];
    const last = buttons[buttons.length - 1];
    if (first === undefined || last === undefined) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      aria-describedby={messageId}
      onCancel={handleCancelEvent}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      <div className={styles.base}>
        <div className={styles.face}>
          <h2 className={styles.title} id={titleId}>
            {title}
          </h2>
          <p className={styles.message} id={messageId}>
            {message}
          </p>
          {children}
          <div className={styles.actions}>
            <Button variant="ghost" data-dialog-cancel onClick={onCancel}>
              {cancelLabel}
            </Button>
            {extraLabel !== undefined && onExtra !== undefined ? <Button onClick={onExtra}>{extraLabel}</Button> : null}
            <Button variant="primary" onClick={onConfirm}>
              {confirmLabel}
            </Button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
