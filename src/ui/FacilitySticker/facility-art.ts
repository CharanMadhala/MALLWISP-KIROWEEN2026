// S12: original sticker art for facility stops (washroom, seating, refreshments, restaurant), in the store-sticker
// style: flat colours from the category palette, 2px ink outlines and an ink base line. The art is plain shape data,
// so the same picture is drawn as SVG in the UI and on a canvas for the 3D map markers (the CSP forbids loading
// SVG as an image there). Each picture uses an 80 x 64 grid.

export type FacilityArtKind = 'washroom' | 'seating' | 'refreshments' | 'restaurant';

export type ArtShape =
  | { t: 'rect'; x: number; y: number; w: number; h: number; r?: number; fill: string; sw?: number }
  | { t: 'circle'; cx: number; cy: number; r: number; fill: string; sw?: number }
  | { t: 'path'; d: string; fill: string; sw?: number };

export const ART_W = 80;
export const ART_H = 64;
export const ART_INK = '#111111';

const SERVICES = '#9ED2C6';
const HOME = '#E6C86E';
const FOOD = '#F08A6C';
const PAPER = '#FAF7F2';
const GLASS = '#FFF1CC';
const WHITE = '#FFFFFF';
const WOOD = '#B9874F';

const BASE: ArtShape = { t: 'rect', x: 2, y: 57, w: 76, h: 4, fill: ART_INK, sw: 0 };

/** Awning stripes from x to x + w, alternating the colour and white. */
function stripes(x: number, y: number, w: number, h: number, count: number, colour: string): ArtShape[] {
  const step = w / count;
  return Array.from({ length: count }, (_, i): ArtShape => ({ t: 'rect', x: x + i * step, y, w: step, h, fill: i % 2 === 0 ? colour : WHITE, sw: 1.5 }));
}

const WASHROOM: readonly ArtShape[] = [
  { t: 'rect', x: 6, y: 16, w: 68, h: 41, fill: SERVICES },
  { t: 'path', d: 'M6 30 H74 M6 44 H74', fill: 'none', sw: 1 },
  { t: 'rect', x: 16, y: 3, w: 48, h: 16, r: 4, fill: WHITE },
  // Man and woman signs, split by a line.
  { t: 'circle', cx: 30, cy: 8, r: 2.4, fill: ART_INK, sw: 0 },
  { t: 'rect', x: 28, y: 11.5, w: 4, h: 5.5, r: 1, fill: ART_INK, sw: 0 },
  { t: 'path', d: 'M40 6 V16', fill: 'none', sw: 1.5 },
  { t: 'circle', cx: 50, cy: 8, r: 2.4, fill: ART_INK, sw: 0 },
  { t: 'path', d: 'M46.5 17 L50 11 L53.5 17 Z', fill: ART_INK, sw: 0 },
  { t: 'rect', x: 13, y: 25, w: 22, h: 32, fill: WHITE },
  { t: 'rect', x: 45, y: 25, w: 22, h: 32, fill: WHITE },
  { t: 'circle', cx: 31, cy: 42, r: 1.6, fill: ART_INK, sw: 0 },
  { t: 'circle', cx: 49, cy: 42, r: 1.6, fill: ART_INK, sw: 0 },
  BASE,
];

const SEATING: readonly ArtShape[] = [
  // A park bench with a potted plant.
  { t: 'rect', x: 15, y: 12, w: 4, h: 30, fill: WOOD },
  { t: 'rect', x: 55, y: 12, w: 4, h: 30, fill: WOOD },
  { t: 'rect', x: 9, y: 14, w: 56, h: 8, r: 2, fill: HOME },
  { t: 'rect', x: 9, y: 25, w: 56, h: 8, r: 2, fill: HOME },
  { t: 'rect', x: 5, y: 37, w: 64, h: 8, r: 2, fill: HOME },
  { t: 'rect', x: 11, y: 45, w: 5, h: 12, fill: '#5A5A5A' },
  { t: 'rect', x: 58, y: 45, w: 5, h: 12, fill: '#5A5A5A' },
  { t: 'path', d: 'M73 40 C66 34 67 26 73 22 C79 26 80 34 73 40 Z', fill: '#6FAF5E', sw: 1.5 },
  { t: 'path', d: 'M73 40 V27', fill: 'none', sw: 1.5 },
  { t: 'path', d: 'M68 46 H78 L76 57 H70 Z', fill: FOOD, sw: 1.5 },
  BASE,
];

const REFRESHMENTS: readonly ArtShape[] = [
  // A snack and coffee cart with a striped awning.
  { t: 'rect', x: 11, y: 20, w: 3, h: 22, fill: WHITE, sw: 1.5 },
  { t: 'rect', x: 66, y: 20, w: 3, h: 22, fill: WHITE, sw: 1.5 },
  ...stripes(6, 6, 68, 14, 6, FOOD),
  { t: 'path', d: 'M33 22 Q31 19 33 16 M39 22 Q37 19 39 16', fill: 'none', sw: 1.5 },
  { t: 'path', d: 'M29 25 H45 L43 40 H31 Z', fill: WHITE },
  { t: 'path', d: 'M45 28 Q50 28 49 32 Q48 36 44 36', fill: 'none', sw: 1.8 },
  { t: 'rect', x: 6, y: 40, w: 68, h: 13, r: 2, fill: PAPER },
  { t: 'rect', x: 6, y: 45, w: 68, h: 3, fill: FOOD, sw: 0 },
  { t: 'circle', cx: 19, cy: 55, r: 4.5, fill: WHITE },
  { t: 'circle', cx: 61, cy: 55, r: 4.5, fill: WHITE },
  BASE,
];

const RESTAURANT: readonly ArtShape[] = [
  // A shopfront with a plate, fork and knife on the sign, a window table and a door.
  { t: 'rect', x: 6, y: 18, w: 68, h: 39, fill: PAPER },
  { t: 'rect', x: 10, y: 3, w: 60, h: 17, r: 4, fill: FOOD },
  { t: 'circle', cx: 40, cy: 11.5, r: 5.5, fill: WHITE, sw: 1.5 },
  { t: 'circle', cx: 40, cy: 11.5, r: 2.5, fill: 'none', sw: 1 },
  { t: 'path', d: 'M28 6 V17 M26 6 V9.5 Q28 12 30 9.5 V6', fill: 'none', sw: 1.5 },
  { t: 'path', d: 'M52 6 Q55 9 53.5 12 L52 12 V17', fill: 'none', sw: 1.5 },
  ...stripes(10, 20, 34, 6, 4, FOOD),
  { t: 'rect', x: 12, y: 27, w: 30, h: 21, fill: GLASS },
  { t: 'path', d: 'M18 44 H36 M27 44 V48', fill: 'none', sw: 1.5 },
  { t: 'rect', x: 49, y: 26, w: 20, h: 31, fill: FOOD },
  { t: 'rect', x: 53, y: 30, w: 12, h: 12, fill: GLASS, sw: 1.5 },
  { t: 'circle', cx: 65, cy: 46, r: 1.6, fill: ART_INK, sw: 0 },
  BASE,
];

export const FACILITY_ART: Readonly<Record<FacilityArtKind, readonly ArtShape[]>> = {
  washroom: WASHROOM,
  seating: SEATING,
  refreshments: REFRESHMENTS,
  restaurant: RESTAURANT,
};

export const FACILITY_ART_LABELS: Readonly<Record<FacilityArtKind, string>> = {
  washroom: 'Washroom',
  seating: 'Seating',
  refreshments: 'Refreshments',
  restaurant: 'Restaurant',
};

/** The art for a routing facility type (`washroom`, `seating`, `refreshments`), or undefined for other types. */
export function artForFacilityType(type: string | undefined): FacilityArtKind | undefined {
  return type === 'washroom' || type === 'seating' || type === 'refreshments' || type === 'restaurant' ? type : undefined;
}

/** Draws the art onto a canvas with its top-left corner at (x, y) and the given width. */
export function drawFacilityArt(ctx: CanvasRenderingContext2D, kind: FacilityArtKind, x: number, y: number, width: number): void {
  const k = width / ART_W;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.strokeStyle = ART_INK;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const shape of FACILITY_ART[kind]) {
    let path: Path2D;
    if (shape.t === 'path') path = new Path2D(shape.d);
    else if (shape.t === 'circle') {
      path = new Path2D();
      path.arc(shape.cx, shape.cy, shape.r, 0, Math.PI * 2);
    } else {
      path = new Path2D();
      if (shape.r !== undefined && shape.r > 0) path.roundRect(shape.x, shape.y, shape.w, shape.h, shape.r);
      else path.rect(shape.x, shape.y, shape.w, shape.h);
    }
    if (shape.fill !== 'none') {
      ctx.fillStyle = shape.fill;
      ctx.fill(path);
    }
    const sw = shape.sw ?? 2;
    if (sw > 0) {
      ctx.lineWidth = sw;
      ctx.stroke(path);
    }
  }
  ctx.restore();
}
