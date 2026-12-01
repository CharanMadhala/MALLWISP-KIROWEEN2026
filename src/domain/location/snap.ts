export const MAX_SNAP_M = 12;

export interface SnapNode {
  id: string;
  floor: string;
  x: number;
  y: number;
  kind: string;
}

export interface Snapped {
  nodeId: string;
  distanceM: number;
}

/** Nearest non-fire node on the floor to a tapped point, or undefined when none is within 12 m. */
export function snapToNode(point: { x: number; y: number }, floor: string, nodes: readonly SnapNode[]): Snapped | undefined {
  let best: Snapped | undefined;
  for (const node of nodes) {
    if (node.floor !== floor || node.kind === 'FIRE') continue;
    const distanceM = Math.hypot(node.x - point.x, node.y - point.y);
    if (best === undefined || distanceM < best.distanceM || (distanceM === best.distanceM && node.id < best.nodeId)) {
      best = { nodeId: node.id, distanceM };
    }
  }
  return best !== undefined && best.distanceM <= MAX_SNAP_M ? best : undefined;
}
