import type { LabelTexture } from './textures';

interface LabelSpriteProps {
  texture: LabelTexture;
  position: [number, number, number];
  /** World height in metres. Width follows the texture aspect. */
  height: number;
  anchorBottom?: boolean;
  renderOrder?: number;
}

/** A camera-facing sprite drawn on top of walls, so labels are never hidden by partitions. */
export function LabelSprite({ texture, position, height, anchorBottom = false, renderOrder = 20 }: LabelSpriteProps) {
  return (
    <sprite position={position} scale={[height * texture.aspect, height, 1]} center={[0.5, anchorBottom ? 0 : 0.5]} renderOrder={renderOrder}>
      <spriteMaterial map={texture.texture} depthTest={false} transparent toneMapped={false} />
    </sprite>
  );
}
