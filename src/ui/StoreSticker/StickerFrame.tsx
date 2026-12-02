import type { CSSProperties, ReactNode } from 'react';
import { cx } from '../cx';
import { CategoryIcon } from './StickerIcon';
import { stickerCategory, STICKER_WIDTH } from './sticker-model';
import type { StickerSize, StickerStyle } from './sticker-model';
import styles from './StickerFrame.module.css';

interface StickerFrameProps {
  style: StickerStyle;
  size: StickerSize;
  name: string;
  group: string | undefined;
  /** Whether the art already carries the name on its sign. When false a readable label chip sits under the art. */
  nameOnSign: boolean;
  children: ReactNode;
}

/** Wrapper shared by the SVG styles: width per size, hard ink offset shadow, and the label chip for small sizes. */
export function StickerFrame({ style, size, name, group, nameOnSign, children }: StickerFrameProps) {
  const info = stickerCategory(group);
  const css = { '--w': `${STICKER_WIDTH[size]}px`, '--cat': info.colour } as CSSProperties;
  return (
    <div className={cx(styles.frame, styles[size])} style={css} aria-hidden="true" data-sticker={style} data-size={size} data-group={group ?? ''}>
      <div className={styles.art}>{children}</div>
      {!nameOnSign && (
        <div className={styles.chip} data-sticker-name="">
          <CategoryIcon group={group} size={12} strokeWidth={2} aria-hidden="true" />
          <span>{name}</span>
        </div>
      )}
    </div>
  );
}
