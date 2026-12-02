import { useId } from 'react';
import { StickerFrame } from './StickerFrame';
import { INK, Plant, SignContent, signPath } from './sticker-parts';
import { ACCENTS, hash32, shade, stickerCategory, storeVariety, WALLS } from './sticker-model';
import type { Variety } from './sticker-model';
import type { StickerProps } from './sticker-types';
import { WindowDisplay } from './window-displays';

const CORRIDOR = '#E7C3A5';
const ROOF = '#DCD3C3';
const GLASS = '#CFE3F5';

function Door({ v, x, accent }: { v: Variety; x: number; accent: string }) {
  const w = 22;
  const top = 30;
  const bottom = 66;
  const body =
    v.door === 'arched'
      ? `M${x},${bottom} L${x},${top + 9} Q${x},${top} ${x + w / 2},${top} Q${x + w},${top} ${x + w},${top + 9} L${x + w},${bottom} Z`
      : `M${x},${bottom} L${x},${top} L${x + w},${top} L${x + w},${bottom} Z`;
  return (
    <g stroke={INK} strokeWidth="1.8" strokeLinejoin="round">
      <path d={body} fill={accent} />
      <path d={`M${x + 3},${bottom - 2} L${x + 3},${top + 11} Q${x + 3},${top + 4} ${x + w / 2},${top + 4} Q${x + w - 3},${top + 4} ${x + w - 3},${top + 11} L${x + w - 3},${bottom - 2} Z`} fill="#FFF1CC" strokeWidth="1.2" />
      {v.door === 'double' && <line x1={x + w / 2} y1={top + 3} x2={x + w / 2} y2={bottom} />}
      <circle cx={x + (v.door === 'double' ? w / 2 - 2.5 : w - 5)} cy={bottom - 15} r="1.3" fill={INK} stroke="none" />
      {v.door === 'double' && <circle cx={x + w / 2 + 2.5} cy={bottom - 15} r="1.3" fill={INK} stroke="none" />}
    </g>
  );
}

function Awning({ v, accent, x, w }: { v: Variety; accent: string; x: number; w: number }) {
  const sw = w / v.stripes;
  return (
    <g stroke={INK} strokeWidth="1.4" strokeLinejoin="round">
      {Array.from({ length: v.stripes }, (_, i) => {
        const fill = i % 2 === 0 ? accent : '#fff';
        const x0 = x + i * sw;
        const d =
          v.awning === 'scallop'
            ? `M${x0},22 L${x0 + sw},22 L${x0 + sw},30 Q${x0 + sw / 2},37 ${x0},30 Z`
            : `M${x0},22 L${x0 + sw},22 L${x0 + sw + 1},31 L${x0 - 1},31 Z`;
        return <path key={i} d={d} fill={fill} />;
      })}
    </g>
  );
}

function Lights({ v, wx, ww, glow }: { v: Variety; wx: number; ww: number; glow: string }) {
  if (v.lights === 'pendants') {
    return (
      <g stroke={INK} strokeWidth="1">
        {[0.2, 0.5, 0.8].map((t) => (
          <g key={t}>
            <line x1={wx + ww * t} y1="33" x2={wx + ww * t} y2="39" />
            <path d={`M${wx + ww * t - 3},44 L${wx + ww * t - 1.5},39 L${wx + ww * t + 1.5},39 L${wx + ww * t + 3},44 Z`} fill={glow} />
          </g>
        ))}
      </g>
    );
  }
  if (v.lights === 'string') {
    return (
      <g stroke={INK} strokeWidth="0.8">
        <path d={`M${wx},34 Q${wx + ww / 2},44 ${wx + ww},34`} fill="none" />
        {[0.1, 0.25, 0.4, 0.55, 0.7, 0.85].map((t, i) => (
          <circle key={t} cx={wx + ww * t} cy={34 + 8 * Math.sin(Math.PI * t) + 0.5} r="1.5" fill={i % 2 === 0 ? glow : '#fff'} />
        ))}
      </g>
    );
  }
  if (v.lights === 'spots') {
    return (
      <g stroke="none">
        {[0.25, 0.75].map((t) => (
          <g key={t}>
            <path d={`M${wx + ww * t},34 L${wx + ww * t - 8},58 L${wx + ww * t + 8},58 Z`} fill="#fff" opacity="0.28" />
            <ellipse cx={wx + ww * t} cy="34" rx="3" ry="1.6" fill={INK} />
          </g>
        ))}
      </g>
    );
  }
  return null;
}

function Prop({ kind, accent }: { kind: Variety['prop']; accent: string }) {
  const s = { stroke: INK, strokeWidth: 1.5, strokeLinejoin: 'round' as const };
  switch (kind) {
    case 'bench':
      return (
        <g {...s}>
          <rect x="52" y="130" width="22" height="4" fill="#B98A5E" />
          <path d="M54,134 L54,140 M72,134 L72,140" />
        </g>
      );
    case 'board':
      return (
        <g {...s}>
          <path d="M54,140 L58,124 L68,124 L72,140 Z" fill="#2B1F47" />
          <path d="M59,129 h8 M58.5,133 h9" stroke="#F4F0FF" strokeWidth="1" />
        </g>
      );
    case 'crate':
      return (
        <g {...s}>
          <rect x="54" y="130" width="14" height="10" fill="#B98A5E" />
          <path d="M54,135 h14" />
          <circle cx="58" cy="127" r="3" fill={accent} />
          <circle cx="64" cy="127" r="3" fill="#FF9F4A" />
        </g>
      );
    case 'balloons':
      return (
        <g {...s}>
          <path d="M60,140 L56,116 M60,140 L64,112 M60,140 L68,118" fill="none" strokeWidth="0.9" />
          <ellipse cx="56" cy="113" rx="4.5" ry="5.5" fill="#E8A0BF" />
          <ellipse cx="64" cy="109" rx="4.5" ry="5.5" fill="#B7A4F5" />
          <ellipse cx="69" cy="115" rx="4.5" ry="5.5" fill="#FF9F4A" />
        </g>
      );
    case 'lamp':
      return (
        <g {...s}>
          <path d="M62,142 L62,116" fill="none" strokeWidth="2" />
          <circle cx="62" cy="114" r="4.5" fill="#FFF1CC" />
          <rect x="58.5" y="140" width="7" height="3" fill={INK} />
        </g>
      );
    default:
      return null;
  }
}

/** Option (a): a detailed illustrated isometric shopfront with shading, a per-category window display and a look seeded by the store id. */
export function DetailedSticker({ storeId, name, group, size = 'md' }: StickerProps) {
  const uid = useId().replace(/:/g, '');
  const v = storeVariety(storeId);
  const info = stickerCategory(group);
  const seed = hash32(storeId) % 97;
  const cat = info.colour;
  const accent = ACCENTS[v.accent] ?? '#B7A4F5';
  const wall = WALLS[v.wall] ?? '#FAF7F2';
  const nameOnSign = size === 'lg';
  const doorLeft = v.doorSide === 'left';
  const wx = doorLeft ? 34 : 6;
  const ww = 60;
  const doorX = doorLeft ? 6 : 72;
  const dark = info.display === 'cinema' || info.display === 'jewels';
  const glow = '#FFD98A';
  const sideColour = shade(wall, 0.18);
  const sideTint = shade(cat, 0.22);
  return (
    <StickerFrame style="detailed" size={size} name={name} group={group} nameOnSign={nameOnSign}>
      <svg viewBox="0 4 184 168" role="presentation" focusable="false">
        <defs>
          <linearGradient id={`${uid}-glass`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFF6DA" />
            <stop offset="1" stopColor={glow} />
          </linearGradient>
          <linearGradient id={`${uid}-wall`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
            <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#2B1F47" stopOpacity="0.1" />
          </linearGradient>
          <clipPath id={`${uid}-win`}>
            <rect x={wx} y="34" width={ww} height="26" />
          </clipPath>
        </defs>
        {/* pavement in the map's corridor tone */}
        <polygon points="18,108 118,158 104,165 4,115" fill={CORRIDOR} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        {/* side wall, shaded, tinted by the category colour */}
        <polygon points="118,90 168,65 168,133 118,158" fill={sideColour} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <polygon points="118,128 168,103 168,133 118,158" fill={sideTint} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
        <g transform="matrix(1 -0.5 0 1 118 90)" stroke={INK} strokeWidth="1.5">
          <rect x="9" y="12" width="14" height="18" fill={GLASS} />
          <rect x="29" y="12" width="14" height="18" fill={GLASS} />
          <path d="M9,12 L23,30 M29,12 L43,30" stroke="#fff" strokeWidth="1.6" opacity="0.55" fill="none" />
        </g>
        {/* roof, with an inset for depth */}
        <polygon points="18,40 118,90 168,65 68,15" fill={ROOF} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <polygon points="26,41 118,87 160,66 68,20" fill={shade(ROOF, 0.14)} stroke={INK} strokeWidth="1" strokeLinejoin="round" />
        <polygon points="92,44 108,52 120,46 104,38" fill="#fff" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
        {/* facade */}
        <g transform="matrix(1 0.5 0 1 18 40)">
          <rect x="0" y="0" width="100" height="68" fill={wall} stroke={INK} strokeWidth="2" />
          <rect x="0" y="0" width="100" height="68" fill={`url(#${uid}-wall)`} />
          <rect x="1" y="62" width="98" height="5" fill={shade(wall, 0.3)} />
          {v.pillars && (
            <g stroke={INK} strokeWidth="1.5">
              <rect x="0" y="22" width="5" height="46" fill={cat} />
              <rect x="95" y="22" width="5" height="46" fill={cat} />
              <path d="M2.5,28 v3 M2.5,38 v3 M2.5,48 v3 M97.5,28 v3 M97.5,38 v3 M97.5,48 v3" stroke="#fff" strokeWidth="1.6" />
            </g>
          )}
          {/* window with glow, display, lights and glare */}
          <rect x={wx - 2} y="32" width={ww + 4} height="30" fill={shade(wall, 0.35)} stroke={INK} strokeWidth="2" />
          <rect x={wx} y="34" width={ww} height="26" fill={dark ? '#3A2D5C' : `url(#${uid}-glass)`} />
          <g clipPath={`url(#${uid}-win)`}>
            <g transform={`translate(${wx} 34)`}>
              <WindowDisplay kind={info.display} seed={seed} />
            </g>
            <Lights v={v} wx={wx} ww={ww} glow={glow} />
            <path d={`M${wx + 6},60 L${wx + 20},34 L${wx + 27},34 L${wx + 13},60 Z`} fill="#fff" opacity="0.22" />
            <path d={`M${wx + 30},60 L${wx + 44},34 L${wx + 47},34 L${wx + 33},60 Z`} fill="#fff" opacity="0.18" />
          </g>
          <rect x={wx} y="34" width={ww} height="26" fill="none" stroke={INK} strokeWidth="1.2" />
          <rect x={wx - 3} y="60" width={ww + 6} height="3.5" fill={accent} stroke={INK} strokeWidth="1.5" />
          <Door v={v} x={doorX} accent={accent} />
          {v.awning === 'none' ? <rect x="3" y="22" width="94" height="4" fill={accent} stroke={INK} strokeWidth="1.5" /> : <Awning v={v} accent={accent} x={3} w={94} />}
          {/* sign board above everything else on the facade */}
          <path d={signPath(v.sign, 6, 1, 88, 20)} fill={cat} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          <path d={signPath(v.sign, 9, 4, 82, 14)} fill="none" stroke="#fff" strokeWidth="0.8" strokeOpacity="0.7" strokeLinejoin="round" />
          <SignContent name={name} group={group} x={6} y={1} w={88} h={20} showName={nameOnSign} maxFont={9.5} />
        </g>
        {(v.plant === 'left' || v.plant === 'both') && <Plant cx={14} base={118} scale={0.85} />}
        {(v.plant === 'right' || v.plant === 'both') && <Plant cx={108} base={160} scale={0.85} />}
        <Prop kind={v.prop} accent={accent} />
      </svg>
    </StickerFrame>
  );
}
