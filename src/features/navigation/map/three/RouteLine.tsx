import { useMemo } from 'react';

import type { FloorVisibility } from '../floor-visibility';
import { MAP_COLOURS } from '../map-colours';
import type { RouteGeometry } from '../route-lines';
import { Instanced } from './Instanced';
import type { InstanceSpec } from './Instanced';
import { LabelSprite } from './LabelSprite';
import { pillTexture } from './textures';

interface RouteLineProps {
  geometry: RouteGeometry;
  floorY: (floor: string) => number;
  visibility: readonly FloorVisibility[];
  floorOrder: (floor: string) => number;
  fontsReady: boolean;
}

const OUTLINE_W = 2.1;
const FILL_W = 1.2;
const LIFT = 0.3;

const CONNECTOR_NAMES = { LIFT: 'Lift', ESC: 'Escalator', STAIR: 'Stairs' } as const;

function ribbon(points: readonly { x: number; y: number }[], y: number, width: number, height: number): { boxes: InstanceSpec[]; joints: InstanceSpec[] } {
  const boxes: InstanceSpec[] = [];
  const joints: InstanceSpec[] = [];
  points.forEach((p, i) => {
    joints.push({ x: p.x, y, z: p.y, sx: width / 2, sy: height, sz: width / 2 });
    const next = points[i + 1];
    if (next === undefined) return;
    const dx = next.x - p.x;
    const dz = next.y - p.y;
    boxes.push({ x: (p.x + next.x) / 2, y, z: (p.y + next.y) / 2, sx: Math.hypot(dx, dz), sy: height, sz: width, rotY: -Math.atan2(dz, dx) });
  });
  return { boxes, joints };
}

/** Route line: ink outline plus a `route` fill, drawn on top of walls so partitions never hide it. */
export function RouteLine({ geometry, floorY, visibility, floorOrder, fontsReady }: RouteLineProps) {
  const shown = useMemo(() => new Map(visibility.filter((v) => v.detail !== 'hidden').map((v) => [v.floor, v.opacity])), [visibility]);

  const layers = useMemo(() => {
    const byOpacity = new Map<number, { outline: InstanceSpec[]; fill: InstanceSpec[]; outlineJ: InstanceSpec[]; fillJ: InstanceSpec[] }>();
    for (const line of geometry.polylines) {
      const opacity = shown.get(line.floor);
      if (opacity === undefined) continue;
      const bucket = byOpacity.get(opacity) ?? { outline: [], fill: [], outlineJ: [], fillJ: [] };
      const y = floorY(line.floor) + LIFT;
      const o = ribbon(line.points, y, OUTLINE_W, 0.1);
      const f = ribbon(line.points, y + 0.08, FILL_W, 0.1);
      bucket.outline.push(...o.boxes);
      bucket.outlineJ.push(...o.joints);
      bucket.fill.push(...f.boxes);
      bucket.fillJ.push(...f.joints);
      byOpacity.set(opacity, bucket);
    }
    return [...byOpacity.entries()];
  }, [geometry, shown, floorY]);

  const arrows = useMemo(
    () =>
      geometry.polylines.flatMap((line) => {
        if (!line.isFinal || !shown.has(line.floor)) return [];
        const a = line.points[line.points.length - 2];
        const b = line.points[line.points.length - 1];
        if (a === undefined || b === undefined) return [];
        return [{ x: b.x, z: b.y, y: floorY(line.floor) + LIFT + 0.2, angle: -Math.atan2(b.y - a.y, b.x - a.x) }];
      }),
    [geometry, shown, floorY],
  );

  const changes = useMemo(
    () =>
      geometry.floorChanges.flatMap((c, index) => {
        const out: { key: string; x: number; z: number; y: number; text?: string }[] = [];
        const up = floorOrder(c.toFloor) > floorOrder(c.fromFloor);
        if (shown.has(c.fromFloor)) {
          out.push({ key: `${c.connectorId}-from`, x: c.from.x, z: c.from.y, y: floorY(c.fromFloor) + LIFT + index * 3, text: `${CONNECTOR_NAMES[c.type]} ${up ? 'up' : 'down'} to ${c.toFloor}` });
        }
        if (shown.has(c.toFloor)) out.push({ key: `${c.connectorId}-to`, x: c.to.x, z: c.to.y, y: floorY(c.toFloor) + LIFT });
        return out;
      }),
    [geometry, shown, floorY, floorOrder],
  );

  const verticals = useMemo<InstanceSpec[]>(
    () =>
      geometry.floorChanges.flatMap((c) => {
        if (!shown.has(c.fromFloor) || !shown.has(c.toFloor)) return [];
        const y1 = floorY(c.fromFloor) + LIFT;
        const y2 = floorY(c.toFloor) + LIFT;
        return [{ x: c.from.x, y: (y1 + y2) / 2, z: c.from.y, sx: 0.5, sy: Math.abs(y2 - y1), sz: 0.5 }];
      }),
    [geometry, shown, floorY],
  );

  const rings = useMemo<InstanceSpec[]>(() => changes.map((c) => ({ x: c.x, y: c.y, z: c.z, sx: 2.4, sy: 0.12, sz: 2.4 })), [changes]);
  const ringFill = useMemo<InstanceSpec[]>(() => changes.map((c) => ({ x: c.x, y: c.y + 0.08, z: c.z, sx: 1.7, sy: 0.12, sz: 1.7 })), [changes]);

  return (
    <group>
      {layers.map(([opacity, l]) => (
        <group key={opacity}>
          <Instanced specs={l.outline} colour={MAP_COLOURS.ink} opacity={opacity} onTop renderOrder={10} />
          <Instanced specs={l.outlineJ} shape="cylinder" colour={MAP_COLOURS.ink} opacity={opacity} onTop renderOrder={10} />
          <Instanced specs={l.fill} colour={MAP_COLOURS.route} opacity={opacity} onTop renderOrder={11} />
          <Instanced specs={l.fillJ} shape="cylinder" colour={MAP_COLOURS.route} opacity={opacity} onTop renderOrder={11} />
        </group>
      ))}
      <Instanced specs={verticals} colour={MAP_COLOURS.route} onTop renderOrder={11} />
      <Instanced specs={rings} shape="cylinder" colour={MAP_COLOURS.ink} onTop renderOrder={12} />
      <Instanced specs={ringFill} shape="cylinder" colour={MAP_COLOURS.route} onTop renderOrder={13} />
      {arrows.map((a, i) => (
        <group key={i} position={[a.x, a.y, a.z]} rotation={[0, a.angle, 0]}>
          <mesh rotation={[0, 0, -Math.PI / 2]} renderOrder={12}>
            <coneGeometry args={[2.6, 5.2, 4]} />
            <meshBasicMaterial color={MAP_COLOURS.ink} depthTest={false} transparent />
          </mesh>
          <mesh rotation={[0, 0, -Math.PI / 2]} position={[0.2, 0.06, 0]} renderOrder={13}>
            <coneGeometry args={[1.7, 3.6, 4]} />
            <meshBasicMaterial color={MAP_COLOURS.route} depthTest={false} transparent />
          </mesh>
        </group>
      ))}
      {fontsReady
        ? changes.flatMap((c) =>
            c.text === undefined ? [] : [<LabelSprite key={c.key} texture={pillTexture(c.text)} position={[c.x, c.y + 2.2, c.z]} height={2.6} anchorBottom renderOrder={20} />],
          )
        : null}
    </group>
  );
}
