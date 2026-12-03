import { BRAND_FACE } from '../../assets/bix/brand-mark';
import { SPRITE_URLS } from '../BixSprite/bix-sprite-asset';
import { cx } from '../cx';
import styles from './BrandMark.module.css';

interface BrandFace {
  approved: boolean;
  files: readonly { width: number; file: string }[];
}

interface BrandMarkProps {
  size?: 'header' | 'footer';
  /** For tests: the face entry to use. Defaults to the generated `brand-mark.ts`. */
  face?: BrandFace;
}

/** The 2x file for the 34px tile: the smallest file at least 64px wide, else the largest. */
function faceUrl(face: BrandFace): string | undefined {
  const sorted = [...face.files].sort((a, b) => a.width - b.width);
  const file = (sorted.find((f) => f.width >= 64) ?? sorted[sorted.length - 1])?.file;
  return file === undefined ? undefined : SPRITE_URLS[file];
}

/**
 * The press tile and the wordmark. The tile shows Bix's face (cut from the approved friendly-wave render, S11 I-18)
 * once the owner has approved it; until then it shows the labelled placeholder.
 */
export function BrandMark({ size = 'header', face = BRAND_FACE }: BrandMarkProps) {
  const url = face.approved ? faceUrl(face) : undefined;
  return (
    <span className={cx(styles.brand, size === 'footer' && styles.footer)}>
      <span className={styles.mark} aria-hidden="true">
        {url !== undefined ? (
          <span className={styles.face}>
            <img src={url} alt="" width={30} height={27} decoding="async" />
          </span>
        ) : (
          <span>
            Bix
            <br />
            mark
          </span>
        )}
      </span>
      <span className={styles.word}>MallWisp</span>
    </span>
  );
}
