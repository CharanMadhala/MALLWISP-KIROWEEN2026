import type { ReactNode } from 'react';
import styles from './ProductArt.module.css';

/**
 * S12: original product illustrations drawn for MallWisp (owner choice "a"): one simple flat drawing per catalogue
 * category, with the 2px ink outline of the design system, tinted by the product's colour attribute when it has one.
 * No photos, logos or third-party art, so there is no licence or copyright risk. Lazy-loaded with the Discovery tiles.
 */

const INK = '#111111';

/** Product colour words from the catalogue, mapped to friendly fills. Unknown words fall back to the category colour. */
const COLOURS: Readonly<Record<string, string>> = {
  black: '#3B3B45',
  white: '#F7F5F0',
  blue: '#7FB3E6',
  navy: '#4D5F93',
  red: '#E77C7C',
  grey: '#B9B6C3',
  gray: '#B9B6C3',
  green: '#8FC79B',
  brown: '#B58763',
  tan: '#D9B48A',
  pink: '#F2A7C3',
  yellow: '#F2D477',
  purple: '#B99AF0',
  orange: '#F4B183',
  beige: '#E8D8BC',
  gold: '#E6C86E',
  silver: '#CFD3DA',
  maroon: '#A65466',
  cream: '#F3DDB0',
};

/** Category group colours (the store category palette tokens, as plain values for SVG fills). */
const GROUP_FILL: Readonly<Record<string, string>> = {
  footwear: '#7FB3E6',
  apparel: '#E8A0BF',
  gifts: '#E6C86E',
  decor: '#E6C86E',
  accessories: '#E8A0BF',
  beauty: '#F4B183',
  electronics: '#8E9BEF',
  toys: '#B99AF0',
  books: '#9ED2C6',
};

type Draw = (fill: string) => ReactNode;

const s = { stroke: INK, strokeWidth: 2.5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

const shoe = (fill: string, sole: string, low = false): ReactNode => (
  <>
    <path {...s} fill={fill} d={low ? 'M14 60 L18 44 Q34 46 44 40 L60 50 Q80 52 86 60 Z' : 'M14 62 L16 36 Q28 40 38 30 L46 40 Q66 46 84 52 Q88 56 86 62 Z'} />
    <path {...s} fill={sole} d="M12 62 H88 V70 H12 Z" />
    {low ? null : <path {...s} fill="none" d="M40 36 L46 32 M44 40 L50 36 M48 43 L54 39" />}
  </>
);

const DRAW: Readonly<Record<string, Draw>> = {
  'footwear.running-shoes': (f) => shoe(f, '#FFFFFF'),
  'footwear.formal-shoes': (f) => shoe(f, '#3B3B45', true),
  'footwear.casual-shoes': (f) => shoe(f, '#F3DDB0'),
  'footwear.sandals': (f) => (
    <>
      <path {...s} fill="#F3DDB0" d="M14 66 Q16 56 30 56 H78 Q88 56 88 64 Q88 70 80 70 H20 Q14 70 14 66 Z" />
      <path {...s} fill={f} d="M34 56 Q40 36 52 36 Q62 36 64 56" />
      <path {...s} fill="none" d="M44 56 V44" />
    </>
  ),
  'apparel.formal-shirts': (f) => (
    <>
      <path {...s} fill={f} d="M34 20 L22 28 L14 46 L24 50 L28 42 V80 H72 V42 L76 50 L86 46 L78 28 L66 20 Q50 30 34 20 Z" />
      <path {...s} fill="#FFFFFF" d="M38 20 L50 32 L62 20 L58 16 H42 Z" />
      <path {...s} fill="#4D5F93" d="M50 32 L46 40 L50 62 L54 40 Z" />
    </>
  ),
  'apparel.casual-shirts': (f) => (
    <>
      <path {...s} fill={f} d="M36 20 L22 28 L14 44 L26 48 L30 40 V80 H70 V40 L74 48 L86 44 L78 28 L64 20 Q50 28 36 20 Z" />
      <path {...s} fill="none" d="M50 26 V80 M56 36 H62" />
    </>
  ),
  'apparel.ethnic-wear': (f) => (
    <>
      <path {...s} fill={f} d="M38 16 L26 24 L20 44 L30 46 L32 36 L28 84 H72 L68 36 L70 46 L80 44 L74 24 L62 16 Q50 24 38 16 Z" />
      <path {...s} fill="none" d="M50 22 V48" />
      <path {...s} fill="#E6C86E" d="M28 76 H72 V84 H28 Z" />
    </>
  ),
  'apparel.kids-wear': (f) => (
    <>
      <path {...s} fill={f} d="M38 26 L26 32 L20 44 L30 48 L32 42 V74 H68 V42 L70 48 L80 44 L74 32 L62 26 Q50 34 38 26 Z" />
      <circle {...s} fill="#F2D477" cx="50" cy="54" r="7" />
    </>
  ),
  'gifts.birthday': (f) => (
    <>
      <path {...s} fill={f} d="M20 44 H80 V82 H20 Z" />
      <path {...s} fill="#E8A0BF" d="M16 34 H84 V46 H16 Z" />
      <path {...s} fill="#E8A0BF" d="M46 46 H54 V82 H46 Z" />
      <path {...s} fill="none" d="M50 34 Q36 18 32 28 Q30 34 50 34 Q64 18 68 28 Q70 34 50 34" />
    </>
  ),
  'decor.idols': (f) => (
    <>
      <path {...s} fill="#F3DDB0" d="M26 74 H74 V84 H26 Z" />
      <path {...s} fill={f} d="M34 74 Q30 50 42 44 Q38 36 42 28 Q50 20 58 28 Q62 36 58 44 Q70 50 66 74 Z" />
      <circle {...s} fill="#F7F5F0" cx="50" cy="34" r="3" />
    </>
  ),
  'decor.home-decor': (f) => (
    <>
      <path {...s} fill={f} d="M38 50 Q30 62 36 80 H64 Q70 62 62 50 Q60 46 62 40 H38 Q40 46 38 50 Z" />
      <path {...s} fill="#8FC79B" d="M50 40 Q40 22 30 24 Q40 30 46 40 M50 40 Q58 20 70 22 Q60 30 54 40" />
    </>
  ),
  'accessories.watches': (f) => (
    <>
      <path {...s} fill="#3B3B45" d="M42 14 H58 L60 30 H40 Z M40 70 H60 L58 86 H42 Z" />
      <circle {...s} fill={f} cx="50" cy="50" r="22" />
      <circle {...s} fill="#FFFFFF" cx="50" cy="50" r="15" />
      <path {...s} fill="none" d="M50 50 V40 M50 50 L57 54" />
    </>
  ),
  'accessories.bags': (f) => (
    <>
      <path {...s} fill="none" d="M36 40 Q36 22 50 22 Q64 22 64 40" />
      <path {...s} fill={f} d="M22 40 H78 L72 82 H28 Z" />
      <path {...s} fill="#E6C86E" d="M44 52 H56 V60 H44 Z" />
    </>
  ),
  'accessories.jewellery': (f) => (
    <>
      <path {...s} fill="none" d="M24 24 Q50 70 76 24" />
      <circle {...s} fill={f} cx="50" cy="58" r="10" />
      <circle {...s} fill="#FFFFFF" cx="50" cy="58" r="4" />
    </>
  ),
  'beauty.skincare': (f) => (
    <>
      <path {...s} fill="#FFFFFF" d="M28 44 H52 V82 H28 Z" />
      <path {...s} fill={f} d="M34 32 H46 V44 H34 Z" />
      <path {...s} fill={f} d="M56 60 H80 V82 H56 Z" />
      <path {...s} fill="#F3DDB0" d="M54 52 H82 V60 H54 Z" />
    </>
  ),
  'beauty.fragrance': (f) => (
    <>
      <path {...s} fill="#3B3B45" d="M42 18 H58 V28 H42 Z" />
      <path {...s} fill={f} d="M30 34 Q30 28 36 28 H64 Q70 28 70 34 V78 Q70 84 64 84 H36 Q30 84 30 78 Z" />
      <path {...s} fill="#FFFFFF" d="M38 48 H62 V64 H38 Z" />
    </>
  ),
  'electronics.accessories': (f) => (
    <>
      <path {...s} fill={f} d="M30 30 Q30 20 40 20 Q50 20 50 30 V46 Q50 52 44 52 H36 Q30 52 30 46 Z" />
      <path {...s} fill={f} d="M56 44 Q56 34 66 34 Q76 34 76 44 V60 Q76 66 70 66 H62 Q56 66 56 60 Z" />
      <path {...s} fill="none" d="M40 52 V72 Q40 80 50 80 Q66 80 66 66" />
    </>
  ),
  'electronics.speakers': (f) => (
    <>
      <path {...s} fill={f} d="M28 18 H72 V84 H28 Z" />
      <circle {...s} fill="#3B3B45" cx="50" cy="62" r="13" />
      <circle {...s} fill="#3B3B45" cx="50" cy="34" r="6" />
    </>
  ),
  'toys.games': (f) => (
    <>
      <path {...s} fill={f} d="M18 54 H46 V82 H18 Z" />
      <path {...s} fill="#F2D477" d="M50 54 H78 V82 H50 Z" />
      <path {...s} fill="#E8A0BF" d="M34 24 H62 V52 H34 Z" />
      <path {...s} fill="none" d="M32 68 H32.5 M64 68 H64.5 M48 38 H48.5" />
    </>
  ),
  'books.stationery': (f) => (
    <>
      <path {...s} fill={f} d="M20 26 Q34 20 48 28 V80 Q34 72 20 78 Z" />
      <path {...s} fill="#FFFFFF" d="M48 28 Q62 20 76 26 V78 Q62 72 48 80 Z" />
      <path {...s} fill="#F2D477" d="M70 46 L84 32 L88 36 L74 50 Z" />
    </>
  ),
};

const FALLBACK: Draw = (f) => (
  <>
    <path {...s} fill={f} d="M24 34 L50 22 L76 34 V70 L50 82 L24 70 Z" />
    <path {...s} fill="none" d="M24 34 L50 46 L76 34 M50 46 V82" />
  </>
);

interface ProductArtProps {
  category: string;
  /** The product's colour attribute, if any. */
  colour?: string | undefined;
  /** Plain-text brand label under the drawing (never a logo). */
  brand: string;
}

export default function ProductArt({ category, colour, brand }: ProductArtProps) {
  const group = category.split('.')[0] ?? '';
  const fill = (colour !== undefined ? COLOURS[colour.toLowerCase()] : undefined) ?? GROUP_FILL[group] ?? '#B99AF0';
  const draw = DRAW[category] ?? FALLBACK;
  return (
    <div className={styles.art} aria-hidden="true">
      <svg viewBox="0 0 100 100" width="100%" height="100%" focusable="false">
        {draw(fill)}
      </svg>
      <small className={styles.brand}>{brand}</small>
    </div>
  );
}
