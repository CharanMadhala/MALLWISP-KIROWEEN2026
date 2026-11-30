import { cx } from '../cx';
import styles from './layout.module.css';

interface EyebrowProps {
  /** Three words or fewer. */
  children: string;
  variant?: 'plain' | 'chip';
}

export function Eyebrow({ children, variant = 'plain' }: EyebrowProps) {
  return <span className={cx(styles.eyebrow, variant === 'chip' && styles.eyebrowChip)}>{children}</span>;
}
