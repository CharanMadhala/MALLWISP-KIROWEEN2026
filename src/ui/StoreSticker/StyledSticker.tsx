import { BadgeSticker } from './BadgeSticker';
import { DetailedSticker } from './DetailedSticker';
import { FlatSticker } from './FlatSticker';
import { IsoSticker } from './IsoSticker';
import type { StickerStyle } from './sticker-model';
import type { StickerProps } from './sticker-types';

/**
 * The one place that decides which storefront sticker style the app uses (roadmap F-03).
 * The owner has not chosen yet: this is a proposal, and changing it here changes every screen.
 */
export const ACTIVE_STICKER_STYLE: StickerStyle = 'detailed';

/** Renders a storefront sticker in the given style (default: the active style). Decorative: the name is always in the text beside it. */
export function StyledSticker({ style = ACTIVE_STICKER_STYLE, ...props }: StickerProps & { style?: StickerStyle }) {
  switch (style) {
    case 'flat':
      return <FlatSticker {...props} />;
    case 'iso':
      return <IsoSticker {...props} />;
    case 'badge':
      return <BadgeSticker {...props} />;
    case 'detailed':
      return <DetailedSticker {...props} />;
  }
}
