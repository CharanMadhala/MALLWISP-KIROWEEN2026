import { BadgeSticker } from './BadgeSticker';
import { DetailedSticker } from './DetailedSticker';
import { FlatSticker } from './FlatSticker';
import { IsoSticker } from './IsoSticker';
import type { StickerStyle } from './sticker-model';
import { ACTIVE_STICKER_STYLE } from './sticker-style';
import type { StickerProps } from './sticker-types';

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
