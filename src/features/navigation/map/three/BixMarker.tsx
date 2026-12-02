import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Sprite } from 'three';

import { resolveBixSpriteAsset } from '../../../../ui/BixSprite/bix-sprite-asset';
import { BIX_MARKER_POSE, bixMarkerPx, markerSource, worldHeightForPx } from '../bix-marker';
import type { ViewState } from './camera-state';
import { LabelSprite } from './LabelSprite';
import { bixPlaceholderTexture, bixSpriteTexture } from './textures';
import type { LabelTexture } from './textures';

const FOV_DEG = 40;

interface BixMarkerProps {
  position: [number, number, number];
  view: ViewState;
  /** Test seam: pass a URL that cannot load to exercise the fallback disc. */
  urlOverride?: string | undefined;
}

/** Loads the approved sprite once. 'failed' means the file could not load and the fallback disc is shown. */
function useBixTexture(urlOverride: string | undefined): LabelTexture | 'failed' | null {
  const invalidate = useThree((s) => s.invalidate);
  const url = useMemo(() => urlOverride ?? resolveBixSpriteAsset(BIX_MARKER_POSE, 'night', 512)?.url, [urlOverride]);
  const [loaded, setLoaded] = useState<{ url: string; result: LabelTexture | 'failed' } | null>(null);
  useEffect(() => {
    if (url === undefined) return;
    let cancelled = false;
    const done = (result: LabelTexture | 'failed') => {
      if (cancelled) return;
      setLoaded({ url, result });
      invalidate();
    };
    bixSpriteTexture(url).then(done, () => done('failed'));
    return () => {
      cancelled = true;
    };
  }, [url, invalidate]);
  if (url === undefined) return 'failed';
  return loaded !== null && loaded.url === url ? loaded.result : null;
}

/** The Bix sprite at the last confirmed node: 40 px on screen (32 to 48), a ring, always drawn above route and pins. Static. */
export function BixMarker({ position, view, urlOverride }: BixMarkerProps) {
  const texture = useBixTexture(urlOverride);
  const ref = useRef<Sprite>(null);
  const viewportH = useThree((s) => s.size.height);

  useFrame(() => {
    const sprite = ref.current;
    if (sprite === null) return;
    const h = worldHeightForPx(bixMarkerPx(), view.distance, FOV_DEG, viewportH);
    sprite.scale.set(h, h, 1);
  });

  const source = markerSource(texture);
  const invalidate = useThree((st) => st.invalidate);
  // The sprite mounts after the texture loads; draw again once it is in the scene (the loop is on demand).
  useEffect(() => {
    if (source !== 'loading') invalidate();
  }, [source, invalidate]);
  if (source === 'loading') return null;
  const tex = texture === null || texture === 'failed' ? bixPlaceholderTexture() : texture;
  return (
    <group position={position}>
      <LabelSprite texture={tex} position={[0, 0, 0]} height={7} anchorBottom renderOrder={30} spriteRef={ref} />
    </group>
  );
}
