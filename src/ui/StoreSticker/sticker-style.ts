import type { StickerStyle } from './sticker-model';

/**
 * The one place that chooses the storefront sticker styles (roadmap F-03). Changing a value here changes every screen.
 * Proposal, not yet owner-approved: option (a) detailed storefront, with option (3) badge as the small variant.
 */
export const ACTIVE_STICKER_STYLE: StickerStyle = 'detailed';
/** Used automatically at 48px tall or below, where a storefront is too fine to read. */
export const SMALL_STICKER_STYLE: StickerStyle = 'badge';
