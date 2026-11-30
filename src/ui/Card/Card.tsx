import type { ReactNode } from 'react';

import { cx } from '../cx';
import styles from './Card.module.css';

type CardVariant = 'static' | 'interactive' | 'paper' | 'accent';

interface CardProps {
  variant?: CardVariant;
  selected?: boolean;
  /** Optional meta row with a hairline top divider. Use plain text inside an interactive card. */
  meta?: ReactNode;
  /** An interactive card with href renders a link. */
  href?: string;
  /** An interactive card with onClick and no href renders a button. */
  onClick?: () => void;
  children: ReactNode;
}

export function Card({ variant = 'static', selected = false, meta, href, onClick, children }: CardProps) {
  const interactive = variant === 'interactive';
  const className = cx(
    styles.card,
    variant === 'paper' && styles.paper,
    variant === 'accent' && styles.accent,
    interactive && styles.interactive,
    selected && styles.selected,
  );
  const content = (
    <>
      <span className={styles.face}>
        {children}
        {meta !== undefined ? <span className={styles.meta}>{meta}</span> : null}
      </span>
    </>
  );

  if (interactive && href !== undefined) {
    return (
      <a className={className} href={href} aria-current={selected ? 'true' : undefined}>
        {content}
      </a>
    );
  }
  if (interactive) {
    return (
      <button className={className} type="button" onClick={onClick} aria-pressed={selected}>
        {content}
      </button>
    );
  }
  return (
    <div className={className} aria-current={selected ? 'true' : undefined}>
      {content}
    </div>
  );
}
