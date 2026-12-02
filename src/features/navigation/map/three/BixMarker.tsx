import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Group, Sprite } from 'three';

import { prefersReducedMotion } from '../../../../ui/motion/reduced-motion';
import { HOP_MS, hopPosition, pulseScale, samePosition } from '../../checkpoint-motion';
import type { Vec3 } from '../../checkpoint-motion';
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

/**
 * The Bix sprite at the last confirmed node: 40 px on screen (32 to 48), a ring, always drawn above route and pins.
 * When the confirmed node changes he hops to it and the marker pulses once (reduced motion: he is simply there).
 */
export function BixMarker({ position, view, urlOverride }: BixMarkerProps) {
  const texture = useBixTexture(urlOverride);
  const ref = useRef<Sprite>(null);
  const groupRef = useRef<Group>(null);
  const viewportH = useThree((s) => s.size.height);
  const invalidate = useThree((st) => st.invalidate);
  const [initial] = useState<[number, number, number]>(position);
  const shown = useRef<Vec3>(position);
  const hop = useRef<{ from: Vec3; to: Vec3; start: number } | null>(null);
  const pulse = useRef(1);
  const [x, y, z] = position;

  // A new confirmed node starts a hop from wherever Bix is drawn now. The position is only moved here and in the frame loop.
  useEffect(() => {
    const target: Vec3 = [x, y, z];
    if (samePosition(shown.current, target)) return;
    if (prefersReducedMotion()) {
      shown.current = target;
      groupRef.current?.position.set(x, y, z);
    } else {
      hop.current = { from: shown.current, to: target, start: performance.now() };
    }
    invalidate();
  }, [x, y, z, invalidate]);

  useFrame(() => {
    const active = hop.current;
    if (active !== null) {
      const t = (performance.now() - active.start) / HOP_MS;
      const done = t >= 1;
      const at = hopPosition(active.from, active.to, t);
      groupRef.current?.position.set(at[0], at[1], at[2]);
      pulse.current = done ? 1 : pulseScale(t);
      if (done) {
        shown.current = active.to;
        hop.current = null;
      }
      invalidate();
    }
    const sprite = ref.current;
    if (sprite === null) return;
    const h = worldHeightForPx(bixMarkerPx(), view.distance, FOV_DEG, viewportH) * pulse.current;
    sprite.scale.set(h, h, 1);
  });

  const source = markerSource(texture);
  // The sprite mounts after the texture loads; draw again once it is in the scene (the loop is on demand).
  useEffect(() => {
    if (source !== 'loading') invalidate();
  }, [source, invalidate]);
  if (source === 'loading') return null;
  const tex = texture === null || texture === 'failed' ? bixPlaceholderTexture() : texture;
  return (
    <group ref={groupRef} position={initial}>
      <LabelSprite texture={tex} position={[0, 0, 0]} height={7} anchorBottom renderOrder={30} spriteRef={ref} />
    </group>
  );
}
