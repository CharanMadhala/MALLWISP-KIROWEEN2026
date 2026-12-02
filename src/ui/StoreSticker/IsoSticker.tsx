import { StickerFrame } from './StickerFrame';
import { Plant, SignContent, INK } from './sticker-parts';
import { ACCENTS, shade, stickerCategory, storeVariety } from './sticker-model';
import type { StickerProps } from './sticker-types';

// Map tokens (design-system-screens.md section 4), repeated as SVG fills. The sticker test checks them against tokens.css.
const CORRIDOR = '#E7C3A5';
const SHOP_FLOOR = '#F6EBD3';
const WALL = '#FFFFFF';
const GLASS = '#CFE3F5';

/** Option 2: a cut-away isometric shop in the 3D map's own look (2:1 angle, white walls, terracotta corridor, category-coloured board). */
export function IsoSticker({ storeId, name, group, size = 'md' }: StickerProps) {
  const v = storeVariety(storeId);
  const cat = stickerCategory(group).colour;
  const accent = ACCENTS[v.accent] ?? '#B7A4F5';
  const nameOnSign = size === 'lg';
  const windows = v.stripes === 4 ? [8, 44] : [22];
  return (
    <StickerFrame style="iso" size={size} name={name} group={group} nameOnSign={nameOnSign}>
      <svg viewBox="-10 0 200 150" role="presentation" focusable="false">
        {/* corridor slab with thickness */}
        <polygon points="-4,89 90,136 184,89 184,84 90,37 -4,84" fill={shade(CORRIDOR, 0.25)} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <polygon points="-4,84 90,131 184,84 90,37" fill={CORRIDOR} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        {/* shop floor */}
        <polygon points="10,80 90,120 170,80 90,40" fill={SHOP_FLOOR} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        {/* back walls, drawn after the floor so they stand on it */}
        <polygon points="10,80 90,40 90,6 10,46" fill={shade(WALL, 0.1)} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <polygon points="90,40 170,80 170,46 90,6" fill={WALL} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <g transform="matrix(1 -0.5 0 1 10 46)">
          {windows.map((x) => (
            <rect key={x} x={x} y="9" width="22" height="14" fill={GLASS} stroke={INK} strokeWidth="1.5" />
          ))}
        </g>
        <g transform="matrix(1 0.5 0 1 90 6)">
          {windows.map((x) => (
            <rect key={x} x={x + 6} y="9" width="22" height="14" fill={GLASS} stroke={INK} strokeWidth="1.5" />
          ))}
        </g>
        {/* counter block */}
        <polygon points="70,80 90,90 90,98 70,88" fill={shade(accent, 0.25)} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
        <polygon points="90,90 110,80 110,88 90,98" fill={shade(accent, 0.1)} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
        <polygon points="90,70 110,80 90,90 70,80" fill={accent} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
        {v.plant !== 'none' && <Plant cx={v.plant === 'right' ? 150 : 36} base={v.plant === 'right' ? 88 : 90} scale={0.8} />}
        {/* name board standing on the front-left edge */}
        <g transform="matrix(1 0.5 0 1 10 80)">
          <rect x="4" y="-26" width="72" height="24" rx="3" fill={cat} stroke={INK} strokeWidth="2" />
          <SignContent name={name} group={group} x={4} y={-26} w={72} h={24} showName={nameOnSign} maxFont={9} />
        </g>
      </svg>
    </StickerFrame>
  );
}
