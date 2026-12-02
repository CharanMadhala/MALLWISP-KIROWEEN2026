import { BIX_MANIFEST, type BixPose, type BixPoseEntry } from '../../assets/bix/manifest';
import { cx } from '../cx';
import { useBixHidden } from './bix-preference';
import { SPRITE_URLS, pickFile } from './bix-sprite-asset';
import styles from './BixSprite.module.css';

export interface BixSpriteProps {
  pose: BixPose;
  /** Display height in CSS pixels. */
  size: number;
  /** Decorative use: no alt text, hidden from assistive technology (bix.md section 12). */
  decorative?: boolean;
  /**
   * Background the sprite sits on. Poses are approved for white and soft lilac ("light") only; a pose shows on
   * "night" only when the owner approved it there (Welcome and Planning poses). Otherwise the placeholder shows.
   */
  surface?: 'light' | 'night';
  /** Sticker treatment from bix.md section 7: white outline plus a hard ink offset, no soft glow. Default on. */
  sticker?: boolean;
  className?: string;
  /** Called when the image file fails to load, so a screen can say pictures are missing. */
  onError?: () => void;
  /** Marks a sprite that belongs to a screen's own layout, so the site-wide companion yields to it. */
  inScreen?: boolean;
}

interface BixSpriteViewProps extends BixSpriteProps {
  manifest: readonly BixPoseEntry[];
  urls: Readonly<Record<string, string>>;
}

/** Same as BixSprite but with the manifest and URLs passed in, so tests can use approved and unapproved data. */
export function BixSpriteView({
  pose,
  size,
  decorative = false,
  sticker = true,
  surface = 'light',
  className,
  onError,
  inScreen = false,
  manifest,
  urls,
}: BixSpriteViewProps) {
  const entry = manifest.find((e) => e.pose === pose);
  const allowed = entry !== undefined && (surface === 'night' ? entry.nightApproved : entry.approved);
  const file = entry !== undefined && allowed ? pickFile(entry, size) : undefined;
  const url = file === undefined ? undefined : urls[file];
  if (entry === undefined || url === undefined) {
    return (
      <span
        className={cx(styles.placeholder, className)}
        {...(inScreen ? { 'data-bix-sprite': '' } : {})}
        style={{ height: size, minWidth: size }}
        {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': `Bix placeholder, ${pose.replace('-', ' ')} pose` })}
      >
        <span className={styles.label}>Bix</span>
        <span className={styles.pose}>{pose}</span>
      </span>
    );
  }
  return (
    <img
      className={cx(styles.sprite, sticker && styles.sticker, className)}
      {...(inScreen ? { 'data-bix-sprite': '' } : {})}
      src={url}
      alt={decorative ? '' : entry.alt}
      {...(decorative ? { 'aria-hidden': true } : {})}
      height={size}
      style={{ height: size, width: 'auto' }}
      loading="lazy"
      decoding="async"
      onError={onError}
    />
  );
}

/**
 * Bix in one of the eight approved poses. Shows a labelled placeholder until the owner approves the pose.
 * Renders nothing when the shopper chose "Hide Bix".
 */
export function BixSprite(props: BixSpriteProps) {
  const hidden = useBixHidden();
  if (hidden) return null;
  return <BixSpriteView {...props} inScreen manifest={BIX_MANIFEST} urls={SPRITE_URLS} />;
}
