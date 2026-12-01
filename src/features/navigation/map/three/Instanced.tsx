import { useThree } from '@react-three/fiber';
import { useLayoutEffect, useRef } from 'react';
import { BackSide, Color, FrontSide, Object3D } from 'three';
import type { InstancedMesh } from 'three';

export interface InstanceSpec {
  /** Centre of the box in scene metres (x east, y up, z south). */
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  rotY?: number;
  /** Per-instance colour; the material colour is then white. */
  colour?: string;
}

interface InstancedProps {
  specs: readonly InstanceSpec[];
  shape?: 'box' | 'cylinder';
  colour?: string;
  opacity?: number;
  /** Draw on top of walls (route and markers). */
  onTop?: boolean;
  backSide?: boolean;
  renderOrder?: number;
}

const dummy = new Object3D();
const tint = new Color();

/** One InstancedMesh (one draw call) for many boxes or cylinders. */
export function Instanced({ specs, shape = 'box', colour = '#FFFFFF', opacity = 1, onTop = false, backSide = false, renderOrder = 0 }: InstancedProps) {
  const ref = useRef<InstancedMesh>(null);
  const invalidate = useThree((s) => s.invalidate);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (mesh === null) return;
    specs.forEach((s, i) => {
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(0, s.rotY ?? 0, 0);
      dummy.scale.set(s.sx, s.sy, s.sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      if (s.colour !== undefined) mesh.setColorAt(i, tint.set(s.colour));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    invalidate();
  }, [specs, invalidate]);

  if (specs.length === 0) return null;
  const perInstance = specs.some((s) => s.colour !== undefined);
  return (
    <instancedMesh
      // A new count needs a new InstancedMesh.
      key={`${shape}-${specs.length}`}
      ref={ref}
      args={[undefined, undefined, specs.length]}
      frustumCulled={false}
      renderOrder={renderOrder}
    >
      {shape === 'box' ? <boxGeometry args={[1, 1, 1]} /> : <cylinderGeometry args={[1, 1, 1, 20]} />}
      <meshLambertMaterial
        color={perInstance ? '#FFFFFF' : colour}
        transparent={opacity < 1 || onTop}
        opacity={opacity}
        depthWrite={opacity >= 1}
        depthTest={!onTop}
        side={backSide ? BackSide : FrontSide}
      />
    </instancedMesh>
  );
}
