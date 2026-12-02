import type { Ref } from 'react';
import type { Sprite } from 'three';

import type { LabelTexture } from './textures';

interface LabelSpriteProps {
  texture: LabelTexture;
  position: [number, number, number];
  /** World height in metres. Width follows the texture aspect. */
  height: number;
  anchorBottom?: boolean;
  renderOrder?: number;
  spriteRef?: Ref<Sprite>;
}

/** A camera-facing sprite drawn on top of walls, so labels are never hidden by partitions. */
export function LabelSprite({ texture, position, height, anchorBottom = false, renderOrder = 20, spriteRef }: LabelSpriteProps) {
  return (
    <sprite ref={spriteRef} position={position} scale={[height * texture.aspect, height, 1]} center={[0.5, anchorBottom ? 0 : 0.5]} renderOrder={renderOrder}>
      <spriteMaterial map={texture.texture} depthTest={false} transparent toneMapped={false} />
    </sprite>
  );
}
