import type { CSSProperties } from 'react';
import { cx } from '../cx';
import { CategoryIcon } from './StickerIcon';
import { ACCENTS, pick, hash32, stickerCategory, storeVariety } from './sticker-model';
import type { StickerProps } from './sticker-types';
import styles from './BadgeSticker.module.css';

/** Option 3: die-cut circular badge. A white cut border, ink outline, hard offset shadow, the category Lucide icon and the name. */
export function BadgeSticker({ storeId, name, group, size = 'md' }: StickerProps) {
  const info = stickerCategory(group);
  const v = storeVariety(storeId);
  const tilt = pick(hash32(storeId), 20, 5) - 2;
  const css = { '--cat': info.colour, '--trim': ACCENTS[v.accent] ?? '#B7A4F5', '--tilt': `${tilt}deg` } as CSSProperties;
  const iconSize = size === 'lg' ? 56 : size === 'md' ? 38 : 22;
  return (
    <div className={cx(styles.badge, styles[size])} style={css} aria-hidden="true" data-sticker="badge" data-size={size} data-group={group ?? ''}>
      <div className={styles.disc}>
        <CategoryIcon group={group} size={iconSize} strokeWidth={2} color="#111111" aria-hidden="true" />
      </div>
      <div className={styles.name} data-sticker-name="">
        <span>{name}</span>
      </div>
    </div>
  );
}
