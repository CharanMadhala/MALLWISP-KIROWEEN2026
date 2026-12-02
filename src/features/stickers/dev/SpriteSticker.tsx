import type { CSSProperties } from 'react';
import { StickerFrame } from '../../../ui/StoreSticker/StickerFrame';
import { hash32, pick, stickerCategory, STICKER_WIDTH } from '../../../ui/StoreSticker/sticker-model';
import type { StickerProps } from '../../../ui/StoreSticker/sticker-types';

// Dev page only (option b): the sprites never reach the production app.
const MODULES = import.meta.glob<string>('../../../assets/stickers/kenney/*.webp', { eager: true, query: '?url', import: 'default' });
export const KENNEY_SPRITES = Object.entries(MODULES)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([path, url]) => ({ file: path.slice(path.lastIndexOf('/') + 1), url }));

/** Option b: a Kenney CC0 building sprite with a category-coloured plinth. The name always sits in the label chip. */
export function SpriteSticker({ storeId, name, group, size = 'md' }: StickerProps) {
  const sprite = KENNEY_SPRITES[pick(hash32(storeId), 30, KENNEY_SPRITES.length)];
  const cat = stickerCategory(group).colour;
  const css = { '--cat': cat } as CSSProperties;
  return (
    <StickerFrame style="detailed" size={size} name={name} group={group} nameOnSign={false}>
      <div style={{ ...css, display: 'grid', placeItems: 'end center', width: '100%', aspectRatio: '1.2', background: `linear-gradient(to top, ${cat} 0 14%, transparent 14%)`, border: '2px solid var(--ink)', borderRadius: 12, overflow: 'hidden', maxWidth: STICKER_WIDTH[size] }}>
        {sprite !== undefined && <img src={sprite.url} alt="" style={{ height: '88%', width: 'auto', objectFit: 'contain' }} />}
      </div>
    </StickerFrame>
  );
}
