/** Pure data for storefront stickers (roadmap F-03): category mapping, seeded variety and name layout. No React. */

export type StickerStyle = 'flat' | 'iso' | 'badge' | 'detailed';
export type StickerSize = 'lg' | 'md' | 'sm';

/** What the window of the detailed storefront shows. One per category group. */
export type DisplayKind =
  | 'gadgets'
  | 'groceries'
  | 'beauty'
  | 'glasses'
  | 'home'
  | 'cafe'
  | 'mannequins'
  | 'jewels'
  | 'shoes'
  | 'books'
  | 'cinema'
  | 'toys';

export interface CategoryInfo {
  /** Store category palette token (design-system-screens.md section 4). */
  token: string;
  /** Same value as the token in src/ui/tokens.css (a unit test keeps them equal), for SVG fills. */
  colour: string;
  display: DisplayKind;
  label: string;
}

const FASHION = { token: '--cat-fashion', colour: '#E8A0BF' } as const;
const FOOTWEAR = { token: '--cat-footwear', colour: '#7FB3E6' } as const;
const BEAUTY = { token: '--cat-beauty', colour: '#F4B183' } as const;
const ELECTRONICS = { token: '--cat-electronics', colour: '#8E9BEF' } as const;
const HOME = { token: '--cat-home', colour: '#E6C86E' } as const;
const FOOD = { token: '--cat-food', colour: '#F08A6C' } as const;
const ENTERTAINMENT = { token: '--cat-entertainment', colour: '#B99AF0' } as const;
const SERVICES = { token: '--cat-services', colour: '#9ED2C6' } as const;

/** The twelve `categoryGroup` values in stores.json mapped onto the eight palette colours. */
export const CATEGORY_GROUPS: Record<string, CategoryInfo> = {
  electronics: { ...ELECTRONICS, display: 'gadgets', label: 'Electronics' },
  supermarket: { ...HOME, display: 'groceries', label: 'Supermarket' },
  beauty: { ...BEAUTY, display: 'beauty', label: 'Beauty' },
  services: { ...SERVICES, display: 'glasses', label: 'Services' },
  'home-gifts': { ...HOME, display: 'home', label: 'Home and gifts' },
  'food-beverage': { ...FOOD, display: 'cafe', label: 'Food and beverage' },
  fashion: { ...FASHION, display: 'mannequins', label: 'Fashion' },
  'accessories-jewellery': { ...FASHION, display: 'jewels', label: 'Accessories and jewellery' },
  'footwear-sports': { ...FOOTWEAR, display: 'shoes', label: 'Footwear and sports' },
  'books-stationery': { ...HOME, display: 'books', label: 'Books and stationery' },
  cinema: { ...ENTERTAINMENT, display: 'cinema', label: 'Cinema' },
  'toys-entertainment': { ...ENTERTAINMENT, display: 'toys', label: 'Toys and entertainment' },
};

const FALLBACK: CategoryInfo = { ...SERVICES, display: 'glasses', label: 'Store' };

export function stickerCategory(group: string | undefined): CategoryInfo {
  return (group !== undefined && CATEGORY_GROUPS[group]) || FALLBACK;
}

/** FNV-1a, 32 bit. Stable across runs and platforms. */
export function hash32(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** An independent small integer in [0, n) for each salt, so traits do not move together. */
export function pick(h: number, salt: number, n: number): number {
  let x = (h ^ Math.imul(salt + 1, 0x9e3779b1)) >>> 0;
  x = Math.imul(x ^ (x >>> 15), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) % n;
}

export type SignShape = 'plain' | 'arch' | 'scallop' | 'angled' | 'pill';
export type AwningKind = 'none' | 'stripes' | 'scallop';
export type LightKind = 'none' | 'pendants' | 'string' | 'spots';
export type DoorKind = 'single' | 'double' | 'arched';
export type PropKind = 'none' | 'bench' | 'board' | 'crate' | 'balloons' | 'lamp';
export type PlantKind = 'none' | 'left' | 'right' | 'both';

export interface Variety {
  sign: SignShape;
  awning: AwningKind;
  stripes: number;
  door: DoorKind;
  doorSide: 'left' | 'right';
  lights: LightKind;
  plant: PlantKind;
  prop: PropKind;
  /** Index into ACCENTS for the awning and trim colour. */
  accent: number;
  /** Index into WALLS for the facade tone. */
  wall: number;
  pillars: boolean;
}

/** Trim colours, all from the design-system palette (primary, accent, cream, primary-soft, white). */
export const ACCENTS = ['#B7A4F5', '#FF9F4A', '#F3DDB0', '#E6DEFF', '#FFFFFF', '#5F4679'] as const;
export const WALLS = ['#FAF7F2', '#F6EBD3', '#E6DEFF', '#FFFFFF'] as const;

const SIGNS: SignShape[] = ['plain', 'arch', 'scallop', 'angled', 'pill'];
const AWNINGS: AwningKind[] = ['none', 'stripes', 'stripes', 'scallop'];
const LIGHTS: LightKind[] = ['none', 'pendants', 'string', 'spots'];
const DOORS: DoorKind[] = ['single', 'double', 'arched'];
const PROPS: PropKind[] = ['none', 'bench', 'board', 'crate', 'balloons', 'lamp'];
const PLANTS: PlantKind[] = ['none', 'left', 'right', 'both'];

/** Deterministic look for a store: the same id always gives the same traits. */
export function storeVariety(storeId: string): Variety {
  const h = hash32(storeId);
  return {
    sign: SIGNS[pick(h, 1, SIGNS.length)] ?? 'plain',
    awning: AWNINGS[pick(h, 2, AWNINGS.length)] ?? 'none',
    stripes: 3 + pick(h, 3, 3),
    door: DOORS[pick(h, 4, DOORS.length)] ?? 'single',
    doorSide: pick(h, 5, 2) === 0 ? 'left' : 'right',
    lights: LIGHTS[pick(h, 6, LIGHTS.length)] ?? 'none',
    plant: PLANTS[pick(h, 7, PLANTS.length)] ?? 'none',
    prop: PROPS[pick(h, 8, PROPS.length)] ?? 'none',
    accent: pick(h, 9, ACCENTS.length),
    wall: pick(h, 10, WALLS.length),
    pillars: pick(h, 11, 2) === 0,
  };
}

/** A compact string of the traits that change the picture, used to count distinct looks. */
export function varietyKey(v: Variety): string {
  return [v.sign, v.awning, v.stripes, v.door, v.doorSide, v.lights, v.plant, v.prop, v.accent, v.wall, v.pillars].join('|');
}

/** Break a name into at most two lines of about `maxChars` characters. The text is never cut when it fits two lines. */
export function splitName(name: string, maxChars: number): string[] {
  const words = name.trim().split(/\s+/);
  if (name.length <= maxChars || words.length < 2) return [name];
  let best = [name];
  let bestScore = Infinity;
  for (let i = 1; i < words.length; i += 1) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    const score = Math.max(a.length, b.length);
    if (score < bestScore) {
      bestScore = score;
      best = [a, b];
    }
  }
  return best;
}

/** SVG font size (user units) that fits the longest line into `width` units; capped so signs stay balanced. */
export function fitFontSize(lines: string[], width: number, max: number, min: number): number {
  const longest = Math.max(...lines.map((l) => l.length), 1);
  const size = width / (longest * 0.58);
  return Math.max(min, Math.min(max, Math.round(size * 10) / 10));
}

/** Display widths in px. The small size is 48px tall (see `SMALL_HEIGHT`). */
export const STICKER_WIDTH: Record<StickerSize, number> = { lg: 240, md: 132, sm: 112 };
export const SMALL_HEIGHT = 48;

const hexToRgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

/** Linear mix of two `#RRGGBB` colours: t = 0 gives `a`, t = 1 gives `b`. */
export function mix(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  const ch = (x: number, y: number) => Math.round(x + (y - x) * t).toString(16).padStart(2, '0');
  return `#${ch(ar, br)}${ch(ag, bg)}${ch(ab, bb)}`.toUpperCase();
}

/** A darker tone for shaded faces: mixes towards the Bix shadow violet so shade stays on palette. */
export const shade = (hex: string, t: number): string => mix(hex, '#2B1F47', t);
