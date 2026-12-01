import { cx } from '../cx';
import styles from './BrandMark.module.css';

interface BrandMarkProps {
  size?: 'header' | 'footer';
}

/** The press tile and the wordmark. Bix face art arrives with I-14; until then the tile shows the labelled placeholder. */
export function BrandMark({ size = 'header' }: BrandMarkProps) {
  return (
    <span className={cx(styles.brand, size === 'footer' && styles.footer)}>
      <span className={styles.mark} aria-hidden="true">
        <span>
          Bix
          <br />
          mark
        </span>
      </span>
      <span className={styles.word}>MallWisp</span>
    </span>
  );
}
