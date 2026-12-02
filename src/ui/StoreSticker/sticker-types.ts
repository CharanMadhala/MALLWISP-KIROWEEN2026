import type { StickerSize } from './sticker-model';

export interface StickerProps {
  /** Store id from stores.json. It seeds the look so every store is different but stable. */
  storeId: string;
  name: string;
  /** `categoryGroup` from stores.json. */
  group: string | undefined;
  size?: StickerSize;
}
