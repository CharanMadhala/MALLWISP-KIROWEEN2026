import { useMemo } from 'react';
import { ExtrudeGeometry, Shape, Path as ThreePath } from 'three';

import type { FloorGeometry } from '../geometry';
import { MAP_COLOURS, MAP_VOID_OPACITY, shopFloorColour } from '../map-colours';
import type { MapData } from '../types';
import { Instanced } from './Instanced';
import type { InstanceSpec } from './Instanced';

interface FloorMeshProps {
  geometry: FloorGeometry;
  /** Scene height of the floor in metres. */
  y: number;
  detail: 'full' | 'footprint';
  opacity: number;
  stores: MapData['stores'];
  selectedStoreIds: ReadonlySet<string>;
  hasRoute: boolean;
}

const SLAB_THICKNESS = 0.6;

function slabGeometry(g: FloorGeometry): ExtrudeGeometry {
  // Shape lies in the x/y plane with plan y negated, so rotating -90 degrees about X puts plan y on scene z.
  const e = g.extent;
  const shape = new Shape();
  shape.moveTo(e.x, -e.y);
  shape.lineTo(e.x + e.w, -e.y);
  shape.lineTo(e.x + e.w, -(e.y + e.h));
  shape.lineTo(e.x, -(e.y + e.h));
  shape.closePath();
  for (const h of g.slabHoles) {
    const hole = new ThreePath();
    hole.moveTo(h.x, -h.y);
    hole.lineTo(h.x + h.w, -h.y);
    hole.lineTo(h.x + h.w, -(h.y + h.h));
    hole.lineTo(h.x, -(h.y + h.h));
    hole.closePath();
    shape.holes.push(hole);
  }
  const geometry = new ExtrudeGeometry(shape, { depth: SLAB_THICKNESS, bevelEnabled: false });
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

export function FloorMesh({ geometry: g, y, detail, opacity, stores, selectedStoreIds, hasRoute }: FloorMeshProps) {
  const slab = useMemo(() => slabGeometry(g), [g]);
  const full = detail === 'full';

  const shops = useMemo<InstanceSpec[]>(
    () =>
      g.units.map((u) => {
        const selected = selectedStoreIds.has(u.id);
        const muted = hasRoute && !selected;
        const colour = selected ? MAP_COLOURS.selected : shopFloorColour(stores[u.id]?.group, muted);
        return { x: u.rect.x + u.rect.w / 2, y: y + 0.07, z: u.rect.y + u.rect.h / 2, sx: u.rect.w, sy: 0.14, sz: u.rect.h, colour };
      }),
    [g, y, stores, selectedStoreIds, hasRoute],
  );
  const corridors = useMemo<InstanceSpec[]>(
    () =>
      g.corridors.map((c) => {
        const dx = c.x2 - c.x1;
        const dz = c.y2 - c.y1;
        const length = Math.hypot(dx, dz) + c.width;
        return { x: (c.x1 + c.x2) / 2, y: y + 0.05, z: (c.y1 + c.y2) / 2, sx: length, sy: 0.1, sz: c.width, rotY: -Math.atan2(dz, dx) };
      }),
    [g, y],
  );
  const gardens = useMemo<InstanceSpec[]>(
    () => g.gardens.map((r) => ({ x: r.rect.x + r.rect.w / 2, y: y + 0.09, z: r.rect.y + r.rect.h / 2, sx: r.rect.w, sy: 0.18, sz: r.rect.h })),
    [g, y],
  );
  const voids = useMemo<InstanceSpec[]>(
    () => g.voids.map((r) => ({ x: r.rect.x + r.rect.w / 2, y: y - 2.4, z: r.rect.y + r.rect.h / 2, sx: r.rect.w, sy: 0.1, sz: r.rect.h })),
    [g, y],
  );
  const walls = useMemo<InstanceSpec[]>(
    () => g.walls.map((w) => ({ x: w.x + w.w / 2, y: y + w.height / 2, z: w.y + w.h / 2, sx: w.w, sy: w.height, sz: w.h })),
    [g, y],
  );
  const outlines = useMemo<InstanceSpec[]>(
    () => walls.map((w) => ({ ...w, sx: w.sx + 0.16, sy: w.sy + 0.16, sz: w.sz + 0.16 })),
    [walls],
  );
  const fireCores = useMemo<InstanceSpec[]>(
    () => g.fireCores.map((f) => ({ x: f.rect.x + f.rect.w / 2, y: y + f.height / 2, z: f.rect.y + f.rect.h / 2, sx: f.rect.w, sy: f.height, sz: f.rect.h })),
    [g, y],
  );
  const pads = useMemo<InstanceSpec[]>(
    () =>
      g.facilities.flatMap((f) =>
        f.rect === undefined ? [] : [{ x: f.rect.x + f.rect.w / 2, y: y + 0.12, z: f.rect.y + f.rect.h / 2, sx: f.rect.w, sy: 0.24, sz: f.rect.h }],
      ),
    [g, y],
  );
  const pillars = useMemo<InstanceSpec[]>(
    () => g.pillars.map((p) => ({ x: p.at.x, y: y + 1.75, z: p.at.y, sx: 0.5, sy: 3.5, sz: 0.5 })),
    [g, y],
  );

  return (
    <group>
      {/* Faded floors skip the full slab: it is the largest transparent surface and costs the most fill rate. */}
      {full ? (
        <mesh geometry={slab} position={[0, y - SLAB_THICKNESS, 0]}>
          <meshLambertMaterial attach="material-0" color={MAP_COLOURS.shopFloor} />
          <meshLambertMaterial attach="material-1" color={MAP_COLOURS.wallLine} />
        </mesh>
      ) : (
        <Instanced specs={corridors} colour={MAP_COLOURS.corridor} opacity={opacity} />
      )}
      <Instanced specs={shops} colour={MAP_COLOURS.shopFloor} opacity={opacity} />
      {full ? (
        <>
          <Instanced specs={corridors} colour={MAP_COLOURS.corridor} />
          <Instanced specs={gardens} colour={MAP_COLOURS.atrium} />
          <Instanced specs={pads} colour={MAP_COLOURS.wallLine} />
          <Instanced specs={voids} colour={MAP_COLOURS.void} opacity={MAP_VOID_OPACITY} />
          <Instanced specs={outlines} colour={MAP_COLOURS.wallLine} backSide />
          <Instanced specs={walls} colour={MAP_COLOURS.wall} />
          <Instanced specs={fireCores} colour={MAP_COLOURS.wallLine} />
          <Instanced specs={pillars} shape="cylinder" colour={MAP_COLOURS.wall} />
        </>
      ) : null}
    </group>
  );
}
