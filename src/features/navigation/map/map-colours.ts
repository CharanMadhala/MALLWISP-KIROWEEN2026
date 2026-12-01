// Mirrors the map-* and cat-* tokens in src/ui/tokens.css (a unit test keeps them equal).
// Three.js cannot read CSS variables, so the scene uses these constants.

export const MAP_COLOURS = {
  bg: '#1B1533',
  corridor: '#E7C3A5',
  shopFloor: '#F6EBD3',
  atrium: '#9CC58A',
  wall: '#FFFFFF',
  wallLine: '#CFC6B8',
  void: '#2B1F47',
  selected: '#FF9F4A',
  route: '#2FD6E6',
  ink: '#111111',
  bixViolet: '#5F4679',
  fireCore: '#E7C3A5',
} as const;

export const MAP_VOID_OPACITY = 0.6;
export const MAP_FADED_OPACITY = 0.18;
export const MAP_DESATURATE = 0.7;

export const CATEGORY_COLOURS = {
  fashion: '#E8A0BF',
  footwear: '#7FB3E6',
  beauty: '#F4B183',
  electronics: '#8E9BEF',
  home: '#E6C86E',
  food: '#F08A6C',
  entertainment: '#B99AF0',
  services: '#9ED2C6',
} as const;

type CategoryPalette = keyof typeof CATEGORY_COLOURS;

/** Category group (stores.json) to the eight-colour store category palette. */
const GROUP_TO_PALETTE: Readonly<Record<string, CategoryPalette>> = {
  fashion: 'fashion',
  'footwear-sports': 'footwear',
  'accessories-jewellery': 'fashion',
  beauty: 'beauty',
  electronics: 'electronics',
  'home-gifts': 'home',
  'books-stationery': 'home',
  'toys-entertainment': 'entertainment',
  supermarket: 'food',
  'food-beverage': 'food',
  services: 'services',
  cinema: 'entertainment',
};

export function categoryColour(group: string | undefined): string | undefined {
  if (group === undefined) return undefined;
  const key = GROUP_TO_PALETTE[group];
  return key === undefined ? undefined : CATEGORY_COLOURS[key];
}

function parse(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function toHex(rgb: readonly [number, number, number]): string {
  return `#${rgb.map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

/** Linear mix of two colours: amount 0 gives `a`, 1 gives `b`. */
export function mixColours(a: string, b: string, amount: number): string {
  const [ar, ag, ab] = parse(a);
  const [br, bg, bb] = parse(b);
  return toHex([ar + (br - ar) * amount, ag + (bg - ag) * amount, ab + (bb - ab) * amount]);
}

/** Moves a colour towards its grey by `amount` (0 keeps it, 1 is fully grey). */
export function desaturate(hex: string, amount: number): string {
  const [r, g, b] = parse(hex);
  const grey = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return toHex([r + (grey - r) * amount, g + (grey - g) * amount, b + (grey - b) * amount]);
}

const SHOP_TINT = 0.35;

/** Shop interior: the cream shop floor tinted by the store's category colour. */
export function shopFloorColour(group: string | undefined, muted: boolean): string {
  const cat = categoryColour(group);
  const base = cat === undefined ? MAP_COLOURS.shopFloor : mixColours(MAP_COLOURS.shopFloor, cat, SHOP_TINT);
  return muted ? desaturate(base, MAP_DESATURATE) : base;
}
