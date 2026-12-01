// Authoring helper: the shared floor geometry (corridors, bays, features) behind the layout files.
// All units are metres. Origin north-west, x east, y south. 140 x 90 m shell, shared by every floor.

export const EXTENT = { widthM: 140, depthM: 90 };
export const GRID = { originX: 5, originY: 3, spacingX: 17, spacingY: 6.5, columns: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] };
export const CORRIDOR_WIDTH = 5;

const STRIP_X = { 1: [6, 27], 2: [27, 47], 3: [47, 67.5], 4: [72.5, 93], 5: [93, 113], 6: [113, 134] };

/** Bays a store can occupy. `face` is the side that touches a corridor. */
export const BAYS = {};
for (const [n, [x0, x1]] of Object.entries(STRIP_X)) {
  BAYS[`N${n}`] = { x0, x1, y0: 2, y1: 19.5, face: 'south' };
  BAYS[`S${n}`] = { x0, x1, y0: 70.5, y1: 88, face: 'north' };
}
const INNER = {
  I1: [14.5, 31, 24.5, 42.5, 'north'],
  I2: [31, 47.5, 24.5, 42.5, 'north'],
  I3: [14.5, 31, 47.5, 65.5, 'south'],
  I4: [31, 47.5, 47.5, 65.5, 'south'],
  I5: [92.5, 109, 24.5, 42.5, 'north'],
  I6: [109, 125.5, 24.5, 42.5, 'north'],
  I7: [92.5, 109, 47.5, 65.5, 'south'],
  I8: [109, 125.5, 47.5, 65.5, 'south'],
};
for (const [id, [x0, x1, y0, y1, face]] of Object.entries(INNER)) BAYS[id] = { x0, x1, y0, y1, face };

/** Small kiosks beside the atrium. The entrance is on the side that touches the ring corridor. */
export const KIOSK_SPOTS = {
  KW1: { x: 52.5, y: 26, w: 4, h: 3.5, side: 'west' },
  KW2: { x: 52.5, y: 38.5, w: 4, h: 3.5, side: 'west' },
  KW3: { x: 52.5, y: 61.5, w: 4, h: 3.5, side: 'west' },
  KE1: { x: 83.5, y: 26, w: 4, h: 3.5, side: 'east' },
  KE2: { x: 83.5, y: 38.5, w: 4, h: 3.5, side: 'east' },
  KE3: { x: 83.5, y: 61.5, w: 4, h: 3.5, side: 'east' },
};

const round = (v) => Math.round(v * 1000) / 1000;

/** Parses 'S2+S3' or 'N1:2/3' into a rectangle and its entrance point. */
export function unitGeometry(spec) {
  const parts = spec.split('+').map((token) => {
    const [bayId, part] = token.split(':');
    const bay = BAYS[bayId];
    if (bay === undefined) throw new Error(`Unknown bay ${bayId}`);
    if (part === undefined) return { ...bay };
    const [i, n] = part.split('/').map(Number);
    const width = (bay.x1 - bay.x0) / n;
    return { ...bay, x0: bay.x0 + width * (i - 1), x1: bay.x0 + width * i };
  });
  const x0 = Math.min(...parts.map((p) => p.x0));
  const x1 = Math.max(...parts.map((p) => p.x1));
  const y0 = Math.min(...parts.map((p) => p.y0));
  const y1 = Math.max(...parts.map((p) => p.y1));
  const area = parts.reduce((sum, p) => sum + (p.x1 - p.x0) * (p.y1 - p.y0), 0);
  if (Math.abs(area - (x1 - x0) * (y1 - y0)) > 1e-6) throw new Error(`Bays ${spec} do not form one rectangle`);
  const face = parts[0].face;
  if (parts.some((p) => p.face !== face)) throw new Error(`Bays ${spec} face different corridors`);
  const entrance = face === 'south' ? { x: round((x0 + x1) / 2), y: y1 } : face === 'north' ? { x: round((x0 + x1) / 2), y: y0 } : null;
  return { rect: { x: round(x0), y: round(y0), w: round(x1 - x0), h: round(y1 - y0) }, entrance };
}

export function kioskGeometry(spot) {
  const k = KIOSK_SPOTS[spot];
  if (k === undefined) throw new Error(`Unknown kiosk spot ${spot}`);
  const entrance = k.side === 'west' ? { x: k.x, y: round(k.y + k.h / 2) } : { x: round(k.x + k.w), y: round(k.y + k.h / 2) };
  return { rect: { x: k.x, y: k.y, w: k.w, h: k.h }, entrance };
}

/** Corridor centre-lines. Crossings are shared vertices. FF, SF and TF have a bridge across the atrium. */
export function corridorsFor(floor) {
  const bridge = floor === 'FF' || floor === 'SF' || floor === 'TF';
  const list = [
    ['North passage', [[12, 22], [50, 22], [70, 22], [90, 22], [128, 22]]],
    ['South passage', [[12, 68], [50, 68], [70, 68], [90, 68], [128, 68]]],
    ['West passage', [[12, 22], [12, 45], [12, 68]]],
    ['East passage', [[128, 22], [128, 45], [128, 68]]],
    ['Atrium ring west', [[50, 22], [50, 45], [50, 68]]],
    ['Atrium ring east', [[90, 22], [90, 45], [90, 68]]],
    ['West cross passage', [[12, 45], [50, 45]]],
    ['East cross passage', [[90, 45], [128, 45]]],
  ];
  if (bridge) list.push(['Atrium bridge', [[50, 45], [90, 45]]]);
  list.push(['North spur', [[70, 22], [70, 8]]], ['South spur', [[70, 68], [70, 82]]]);
  return list.map(([name, points], i) => ({
    id: `CR-${floor}-${String(i + 1).padStart(2, '0')}`,
    name,
    widthM: CORRIDOR_WIDTH,
    points,
  }));
}

export function voidsFor(floor) {
  if (floor === 'LGF' || floor === 'UGF') return { voids: [], gardens: [{ id: `GD-${floor}-01`, name: 'Atrium garden and activity area', rect: { x: 60, y: 28, w: 20, h: 34 } }] };
  return {
    voids: [
      { id: `VD-${floor}-01`, rect: { x: 60, y: 26, w: 20, h: 14 } },
      { id: `VD-${floor}-02`, rect: { x: 60, y: 50, w: 20, h: 14 } },
    ],
    gardens: [],
  };
}

export const FIRE_CORES = (floor) => [
  { id: `FC-${floor}-01`, rect: { x: 1, y: 1, w: 4, h: 4 } },
  { id: `FC-${floor}-02`, rect: { x: 135, y: 1, w: 4, h: 4 } },
  { id: `FC-${floor}-03`, rect: { x: 1, y: 85, w: 4, h: 4 } },
  { id: `FC-${floor}-04`, rect: { x: 135, y: 85, w: 4, h: 4 } },
];

const pad2 = (n) => String(n).padStart(2, '0');

/** Non-store landmarks for one floor. */
export function landmarksFor(floor) {
  const id = (type, n) => `LM-${floor}-${type}-${pad2(n)}`;
  const list = [];
  const add = (type, n, name, at, description, aliases, provenance, rect) => {
    const entry = { id: id(type, n), type, name, at, aliases, description, provenance };
    if (rect !== undefined) entry.rect = rect;
    list.push(entry);
  };

  // Lifts: two clusters with two shafts each, same plan position on every floor.
  add('LIFT', 1, 'West lift (north)', { x: 6.5, y: 34 }, 'Lift in the west cluster, north shaft, on the west passage.', ['lift', 'west lift', 'west lift north', 'lift 1', 'elevator'], 'layout-reference', { x: 4, y: 31, w: 5, h: 6 });
  add('LIFT', 2, 'East lift (north)', { x: 133.5, y: 34 }, 'Lift in the east cluster, north shaft, on the east passage.', ['lift', 'east lift', 'east lift north', 'lift 2', 'elevator'], 'layout-reference', { x: 131, y: 31, w: 5, h: 6 });
  add('LIFT', 3, 'West lift (south)', { x: 6.5, y: 56 }, 'Lift in the west cluster, south shaft, on the west passage.', ['lift', 'west lift', 'west lift south', 'lift 3', 'elevator'], 'layout-reference', { x: 4, y: 53, w: 5, h: 6 });
  add('LIFT', 4, 'East lift (south)', { x: 133.5, y: 56 }, 'Lift in the east cluster, south shaft, on the east passage.', ['lift', 'east lift', 'east lift south', 'lift 4', 'elevator'], 'layout-reference', { x: 131, y: 53, w: 5, h: 6 });

  // Escalator banks and public staircases beside the atrium.
  add('ESC', 1, 'West escalators', { x: 56.5, y: 35 }, 'Escalator bank on the west side of the atrium, up and down.', ['escalator', 'escalators', 'west escalator', 'atrium escalator'], 'layout-reference', { x: 55, y: 32, w: 3, h: 6 });
  add('ESC', 2, 'East escalators', { x: 83.5, y: 55 }, 'Escalator bank on the east side of the atrium, up and down.', ['escalator', 'escalators', 'east escalator', 'atrium escalator'], 'layout-reference', { x: 82, y: 52, w: 3, h: 6 });
  add('STAIR', 1, 'West atrium staircase', { x: 56.5, y: 57 }, 'Public open staircase on the west side of the atrium.', ['stairs', 'staircase', 'west stairs', 'atrium stairs'], 'created-demo', { x: 55, y: 54, w: 3, h: 6 });
  add('STAIR', 2, 'East atrium staircase', { x: 83.5, y: 35 }, 'Public open staircase on the east side of the atrium.', ['stairs', 'staircase', 'east stairs', 'atrium stairs'], 'created-demo', { x: 82, y: 32, w: 3, h: 6 });

  // Fire stairs and fire exits: safety information only, never routed.
  const cores = [[1, 'North-west', 3, 3], [2, 'North-east', 137, 3], [3, 'South-west', 3, 87], [4, 'South-east', 137, 87]];
  for (const [n, where, x, y] of cores) {
    add('FSTAIR', n, `${where} fire stair`, { x, y }, `Fire stair core in the ${where.toLowerCase()} corner. Safety information only, not a route.`, [`${where.toLowerCase()} fire stair`, 'fire stairs', 'emergency stairs'], 'layout-reference');
  }
  add('EXIT', 1, 'North fire exit', { x: 70, y: 1 }, 'Fire exit at the north end of the north spur. Safety information only, not a route.', ['fire exit', 'emergency exit', 'north fire exit'], 'layout-reference');
  add('EXIT', 2, 'West fire exit', { x: 2, y: 45 }, 'Fire exit at the west end of the west cross passage. Safety information only, not a route.', ['fire exit', 'emergency exit', 'west fire exit'], 'layout-reference');

  // Washrooms.
  if (floor === 'UGF') {
    add('WC', 1, "Men's washroom", { x: 68.5, y: 3.5 }, "Men's washroom at the north end of the north spur.", ['toilet', 'washroom', 'restroom', 'mens toilet', "men's washroom"], 'created-demo');
    add('WC', 2, "Women's washroom", { x: 71.5, y: 3.5 }, "Women's washroom at the north end of the north spur.", ['toilet', 'washroom', 'restroom', 'womens toilet', "women's washroom"], 'created-demo');
  } else {
    add('WC', 1, "Men's washroom", { x: 6, y: 26 }, "Men's washroom near the west passage.", ['toilet', 'washroom', 'restroom', 'mens toilet', "men's washroom"], 'layout-reference');
    add('WC', 2, "Women's washroom", { x: 6, y: 28.5 }, "Women's washroom near the west passage.", ['toilet', 'washroom', 'restroom', 'womens toilet', "women's washroom"], 'layout-reference');
  }

  // Seating and atrium.
  add('SEAT', 1, 'West atrium benches', { x: 55.5, y: 49.5 }, 'Benches on the west side of the atrium.', ['seating', 'benches', 'sit down', 'atrium benches'], 'created-demo');
  add('SEAT', 2, 'East atrium benches', { x: 84.5, y: 49.5 }, 'Benches on the east side of the atrium.', ['seating', 'benches', 'sit down', 'atrium benches'], 'created-demo');
  const atriumName = floor === 'LGF' || floor === 'UGF' ? 'Central atrium garden' : 'Central atrium';
  add('ATRIUM', 1, atriumName, { x: 70, y: 45 }, floor === 'LGF' || floor === 'UGF' ? 'Green atrium with an activity area, between the two escalator banks.' : 'Open atrium void seen from the floor, between the two escalator banks.', ['atrium', 'central atrium', 'garden', 'activity area'], 'layout-reference');
  if (floor === 'FF' || floor === 'SF' || floor === 'TF') {
    add('BRIDGE', 1, 'Atrium bridge', { x: 70, y: 45 }, 'Bridge that crosses the atrium between the two voids.', ['bridge', 'connecting bridge', 'atrium bridge'], 'layout-reference');
  }

  // Entrances and floor-specific features.
  if (floor === 'LGF') {
    add('ENT', 1, 'West entrance lobby', { x: 16.5, y: 70.5 }, 'Entrance lobby with the parking link, in the south-west.', ['entrance', 'west entrance', 'west lobby', 'lobby', 'basement', 'parking link'], 'layout-reference');
  }
  if (floor === 'UGF') {
    add('ENT', 1, 'Main entrance', { x: 70, y: 85 }, 'Main entrance at the south end of the south spur.', ['entrance', 'main entrance', 'south entrance', 'main door'], 'layout-reference');
    add('ENT', 2, 'East entrance', { x: 135, y: 45 }, 'Second entry on the east side.', ['entrance', 'east entrance', 'east door', 'east entry'], 'layout-reference');
  }
  if (floor === 'TF') {
    add('FOOD', 1, 'Moonlit Food Court', { x: 31, y: 33 }, 'Food court dining hall beside the food outlets.', ['food court', 'foodcourt', 'eating area', 'food'], 'layout-reference');
    add('SEAT', 3, 'Food court seating', { x: 22, y: 36 }, 'Large seating area of the food court.', ['seating', 'food court seating', 'tables'], 'layout-reference');
  }
  return list;
}

const inRect = (px, py, r, margin = 0) => px > r.x - margin && px < r.x + r.w + margin && py > r.y - margin && py < r.y + r.h + margin;

/** Distance from a point to the closed rectangle of a corridor segment (0 when inside). */
function distToRect(px, py, r) {
  const dx = Math.max(r.x - px, 0, px - (r.x + r.w));
  const dy = Math.max(r.y - py, 0, py - (r.y + r.h));
  return Math.hypot(dx, dy);
}

export function corridorRects(corridors) {
  const hw = CORRIDOR_WIDTH / 2;
  const rects = [];
  for (const c of corridors) {
    for (let i = 1; i < c.points.length; i++) {
      const [ax, ay] = c.points[i - 1];
      const [bx, by] = c.points[i];
      const x0 = Math.min(ax, bx) - hw;
      const y0 = Math.min(ay, by) - hw;
      rects.push({ x: x0, y: y0, w: Math.max(ax, bx) + hw - x0, h: Math.max(ay, by) + hw - y0 });
    }
  }
  return rects;
}

/** Pillars exist where a grid point is within 4.5 m of a corridor and not inside anything solid. */
export function pillarsFor(layout) {
  const solids = [
    ...layout.units.map((u) => u.rect),
    ...layout.voids.map((v) => v.rect),
    ...layout.gardens.map((g) => g.rect),
    ...layout.fireCores.map((f) => f.rect),
    ...layout.landmarks.filter((l) => l.rect !== undefined).map((l) => l.rect),
  ];
  const walk = corridorRects(layout.corridors);
  const out = [];
  GRID.columns.forEach((col, ci) => {
    for (let row = 1; row <= 14; row++) {
      const x = GRID.originX + GRID.spacingX * ci;
      const y = GRID.originY + GRID.spacingY * (row - 1);
      if (solids.some((r) => inRect(x, y, r, 0.01))) continue;
      if (!walk.some((r) => distToRect(x, y, r) <= 4.5)) continue;
      out.push({ col, row, at: { x, y } });
    }
  });
  return out;
}
