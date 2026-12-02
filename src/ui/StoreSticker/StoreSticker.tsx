import { StyledSticker } from './StyledSticker';
import { ACTIVE_STICKER_STYLE, SMALL_STICKER_STYLE } from './sticker-style';
import type { StickerProps } from './sticker-types';

/**
 * The storefront sticker used on every screen. `sm` is the 48px-tall size and switches to the small style
 * automatically. Decorative: the full store name is always in the text beside it. Real brand names are plain text, never logos.
 */
export function StoreSticker({ size = 'md', ...props }: StickerProps) {
  return <StyledSticker {...props} size={size} style={size === 'sm' ? SMALL_STICKER_STYLE : ACTIVE_STICKER_STYLE} />;
}
