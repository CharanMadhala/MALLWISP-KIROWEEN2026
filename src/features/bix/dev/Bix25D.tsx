import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CanvasTexture, SRGBColorSpace } from 'three';
import type { Group, Mesh, Texture } from 'three';

import type { BixPose } from '../../../assets/bix/manifest';
import { resolveBixSpriteAsset } from '../../../ui/BixSprite/bix-sprite-asset';

/** Option B (preview only): the approved sprite as a card with depth. Never imported by the production app. */
export const MAX_TILT_DEG = 8;
const DAMPING = 6;

export interface Bix25DProps {
  pose: BixPose;
  surface: 'light' | 'night';
  reducedMotion: boolean;
}

function silhouette(image: HTMLImageElement, color: string): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext('2d');
  if (ctx !== null) {
    ctx.drawImage(image, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

interface Layers {
  sprite: Texture;
  outline: Texture;
  shadow: Texture;
  aspect: number;
}

function useLayers(url: string | undefined): Layers | undefined {
  const [layers, setLayers] = useState<Layers | undefined>(undefined);
  useEffect(() => {
    if (url === undefined) return undefined;
    let alive = true;
    const image = new Image();
    image.onload = () => {
      if (!alive) return;
      const sprite = new CanvasTexture(image);
      sprite.colorSpace = SRGBColorSpace;
      setLayers({ sprite, outline: silhouette(image, '#ffffff'), shadow: silhouette(image, '#111111'), aspect: image.naturalWidth / image.naturalHeight });
    };
    image.src = url;
    return () => {
      alive = false;
    };
  }, [url]);
  return layers;
}

function Scene({ layers, surface, reducedMotion }: { layers: Layers; surface: 'light' | 'night'; reducedMotion: boolean }) {
  const group = useRef<Group>(null);
  const shadowRef = useRef<Mesh>(null);
  const outlineRef = useRef<Mesh>(null);
  const spriteRef = useRef<Mesh>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const tilt = useRef({ x: 0, y: 0 });
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);
  const h = 2.2;
  const w = h * layers.aspect;

  useEffect(() => {
    if (reducedMotion) return undefined;
    const el = gl.domElement;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      pointer.current = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: ((e.clientY - r.top) / r.height) * 2 - 1 };
      invalidate();
    };
    const leave = () => {
      pointer.current = { x: 0, y: 0 };
      invalidate();
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    // Slow bob: a timer asks for a repaint; nothing runs while the tab is hidden.
    const timer = window.setInterval(() => {
      if (!document.hidden) invalidate();
    }, 33);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
      window.clearInterval(timer);
    };
  }, [gl, invalidate, reducedMotion]);

  useFrame((state, delta) => {
    const g = group.current;
    if (g === null) return;
    if (reducedMotion) {
      g.rotation.set(0, 0, 0);
      g.position.set(0, 0, 0);
      return;
    }
    const max = (MAX_TILT_DEG * Math.PI) / 180;
    const k = 1 - Math.exp(-DAMPING * delta);
    const targetY = pointer.current.x * max;
    const targetX = pointer.current.y * max;
    tilt.current.x += (targetX - tilt.current.x) * k;
    tilt.current.y += (targetY - tilt.current.y) * k;
    g.rotation.x = Math.max(-max, Math.min(max, tilt.current.x));
    g.rotation.y = Math.max(-max, Math.min(max, tilt.current.y));
    g.position.y = Math.sin(state.clock.elapsedTime * 1.4) * 0.05;
    // Soft parallax: deeper layers shift less than the sprite as the card turns.
    const depth = [0.2, 0.1, 0.3, 0.6] as const;
    [shadowRef, outlineRef, spriteRef].forEach((ref, i) => {
      if (ref.current !== null) ref.current.position.x = (i === 0 ? 0.14 : 0) - tilt.current.y * (depth[i] ?? 0);
    });
    if (Math.abs(targetX - tilt.current.x) > 0.001 || Math.abs(targetY - tilt.current.y) > 0.001) state.invalidate();
  });

  const cardColor = surface === 'night' ? '#2B1F47' : '#FAF7F2';
  return (
    <group ref={group}>
      <mesh position={[0, 0, -0.3]}>
        <planeGeometry args={[w + 1.2, h + 1.2]} />
        <meshBasicMaterial color="#111111" />
      </mesh>
      <mesh position={[0, 0, -0.2]}>
        <planeGeometry args={[w + 1.1, h + 1.1]} />
        <meshBasicMaterial color={cardColor} />
      </mesh>
      <mesh ref={shadowRef} position={[0.14, -0.14, -0.05]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={layers.shadow} transparent />
      </mesh>
      <mesh ref={outlineRef} position={[0, 0, 0.05]} scale={1.04}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={layers.outline} transparent />
      </mesh>
      <mesh ref={spriteRef} position={[0, 0, 0.15]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={layers.sprite} transparent />
      </mesh>
    </group>
  );
}

export function hasWebGl(): boolean {
  try {
    return document.createElement('canvas').getContext('webgl2') !== null;
  } catch {
    return false;
  }
}

export default function Bix25D({ pose, surface, reducedMotion }: Bix25DProps) {
  const asset = resolveBixSpriteAsset(pose, 'light', 512);
  const layers = useLayers(asset?.url);
  const supported = useMemo(() => hasWebGl(), []);
  if (!supported) {
    return <p data-testid="bix25d-fallback">3D preview unavailable: this browser has no WebGL. Option A still works.</p>;
  }
  if (asset === undefined) {
    return <p data-testid="bix25d-fallback">The {pose} pose is not owner-approved yet, so the preview shows no sprite.</p>;
  }
  return (
    <div role="img" aria-label={`Option B, 2.5D card with ${asset.alt}`} data-testid="bix25d" data-motion={reducedMotion ? 'static' : 'live'} style={{ width: '100%', height: '100%' }}>
      <Canvas flat frameloop="demand" dpr={[1, 2]} camera={{ position: [0, 0, 7], fov: 35 }} onCreated={(s) => s.invalidate()}>
        {layers === undefined ? null : <Scene layers={layers} surface={surface} reducedMotion={reducedMotion} />}
      </Canvas>
    </div>
  );
}
