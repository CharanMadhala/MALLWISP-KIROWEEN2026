import type { CSSProperties } from 'react';
import { cx } from '../cx';
import styles from './StoreSticker.module.css';

interface StoreStickerProps {
  name: string;
  /** Category colour from the store category palette. Falls back to the footwear blue. */
  colour?: string | undefined;
  size?: 'default' | 'sm';
}

/** A miniature storefront with the store name on its sign. Decorative: the name is always in the text beside it. */
export function StoreSticker({ name, colour, size = 'default' }: StoreStickerProps) {
  const style = colour === undefined ? undefined : ({ '--cat': colour } as CSSProperties);
  return (
    <div className={cx(styles.sticker, size === 'sm' && styles.sm)} style={style} aria-hidden="true">
      <div className={styles.sign}>{name}</div>
      <div className={styles.front}>
        <span />
        <span />
        <span />
      </div>
      <div className={styles.base} />
    </div>
  );
}
