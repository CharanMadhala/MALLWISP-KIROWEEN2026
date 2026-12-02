import { forwardRef } from 'react';
import type { Ref } from 'react';

import { BIX_MANIFEST } from '../../assets/bix/manifest';
import { BixSpriteView } from '../../ui/BixSprite/BixSprite';
import { SPRITE_URLS } from '../../ui/BixSprite/bix-sprite-asset';
import { Bubble } from '../../ui/Bubble/Bubble';
import { cx } from '../../ui/cx';
import styles from './BixCompanion.module.css';
import { needsTile } from './companion-state';
import type { Companion } from './companion-state';
import { CuriousAccent, LiftDoor, RoutePlanningCard } from './expressions/Expressions';

export interface BixCompanionViewProps {
  companion: Companion;
  /** Sprite height in CSS pixels. */
  size: number;
  /** The surface under Bix. A dark one puts poses that are not night-approved on a light tile. */
  surface: 'light' | 'night';
  /** Whether the bubble with `companion.line` shows. */
  showBubble: boolean;
  /** `false` hides the companion (no free spot). */
  placed: boolean;
  /** `right` slots put the bubble on the left of the sprite. */
  side: 'left' | 'right';
  motion: 'static' | 'live';
  /** The sprite file did not load. */
  onSpriteError: () => void;
}

/** The companion markup. Pure presentation: placement, motion and state live in BixCompanionContainer. */
export const BixCompanionView = forwardRef<HTMLDivElement, BixCompanionViewProps & { figureRef?: Ref<HTMLDivElement> }>(
  function BixCompanionView(props, ref) {
    const { companion, size, surface, showBubble, placed, side, motion, onSpriteError, figureRef } = props;
    const tiled = surface === 'night' && needsTile(companion.pose);
    const spriteSurface = tiled ? 'light' : surface;
    const sprite = (
      <BixSpriteView pose={companion.pose} size={size} decorative surface={spriteSurface} manifest={BIX_MANIFEST} urls={SPRITE_URLS} onError={onSpriteError} />
    );
    return (
      <div
        ref={ref}
        className={cx(styles.root, side === 'right' && styles.rootRight)}
        data-testid="bix-companion"
        data-bix-state={companion.state}
        data-bix-pose={companion.pose}
        data-bix-expression={companion.expression}
        data-bix-placed={placed ? 'true' : 'false'}
        data-bix-motion={motion}
        data-bix-tile={tiled ? 'true' : 'false'}
        aria-hidden="true"
      >
        <div className={styles.stage}>
          {companion.expression === 'floor-transition' ? <LiftDoor /> : null}
          <div ref={figureRef} className={cx(styles.figure, companion.expression === 'curious' && styles.tilted)}>
            {tiled ? <span className={styles.tile}>{sprite}</span> : sprite}
          </div>
          {companion.expression === 'route-planning' ? <RoutePlanningCard /> : null}
          {companion.expression === 'curious' ? <CuriousAccent /> : null}
        </div>
        {showBubble ? (
          <div className={styles.bubble}>
            <Bubble>{companion.line}</Bubble>
          </div>
        ) : null}
      </div>
    );
  },
);
