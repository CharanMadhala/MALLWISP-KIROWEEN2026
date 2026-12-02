import { CategoryIcon } from './StickerIcon';
import { fitFontSize, splitName } from './sticker-model';
import type { SignShape } from './sticker-model';

export const INK = '#111111';
export const LEAF = '#6FAF5E';
export const LEAF_DARK = '#3E7D3A';
export const POT = '#E7C3A5';

/** Outline path of a sign board for the five shapes. The top edge may rise a few units above `y`. */
export function signPath(shape: SignShape, x: number, y: number, w: number, h: number): string {
  const b = y + h;
  const r = x + w;
  switch (shape) {
    case 'arch':
      return `M${x},${b} L${x},${y + 7} Q${x + w / 2},${y - 9} ${r},${y + 7} L${r},${b} Z`;
    case 'scallop': {
      const n = 4;
      const bw = w / n;
      let d = `M${x},${b} L${x},${y + 5}`;
      for (let i = 0; i < n; i += 1) d += ` q${bw / 2},-9 ${bw},0`;
      return `${d} L${r},${b} Z`;
    }
    case 'angled':
      return `M${x},${b} L${x},${y + 7} L${x + 9},${y} L${r - 9},${y} L${r},${y + 7} L${r},${b} Z`;
    case 'pill': {
      const rr = h / 2;
      return `M${x + rr},${y} L${r - rr},${y} A${rr},${rr} 0 0 1 ${r - rr},${b} L${x + rr},${b} A${rr},${rr} 0 0 1 ${x + rr},${y} Z`;
    }
    default:
      return `M${x},${b} L${x},${y + 3} Q${x},${y} ${x + 3},${y} L${r - 3},${y} Q${r},${y} ${r},${y + 3} L${r},${b} Z`;
  }
}

interface SignContentProps {
  name: string;
  group: string | undefined;
  /** Sign rectangle in the caller's coordinates. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Draw the name. When false, two soft bars stand in for text and the name goes in the label chip. */
  showName: boolean;
  maxFont?: number;
}

/** Category icon tile on the left of the sign plus the sign text (or placeholder bars). */
export function SignContent({ name, group, x, y, w, h, showName, maxFont = 12 }: SignContentProps) {
  const tile = Math.min(h - 4, 14);
  const tx = x + 4;
  const ty = y + (h - tile) / 2 + 1;
  const textX = tx + tile + 4;
  const textW = x + w - 5 - textX;
  const lines = showName ? splitName(name, h >= 20 ? 14 : 22) : [];
  const heightCap = lines.length > 1 ? (h - 5) / 2.24 : maxFont;
  const font = showName ? Math.min(fitFontSize(lines, textW, maxFont, 4), heightCap) : 0;
  const lineH = font * 1.12;
  const cy = y + h / 2 + 1;
  return (
    <g>
      <circle cx={tx + tile / 2} cy={ty + tile / 2} r={tile / 2} fill="#fff" stroke={INK} strokeWidth="1.5" />
      <CategoryIcon group={group} x={tx + tile * 0.18} y={ty + tile * 0.18} width={tile * 0.64} height={tile * 0.64} strokeWidth={2.4} color={INK} aria-hidden="true" />
      {showName ? (
        <text x={textX + textW / 2} y={cy - ((lines.length - 1) * lineH) / 2 + font * 0.34} textAnchor="middle" fontFamily="'Space Grotesk', system-ui, sans-serif" fontWeight={700} fontSize={font} fill={INK}>
          {lines.map((line, i) => (
            <tspan key={line} x={textX + textW / 2} dy={i === 0 ? 0 : lineH}>
              {line}
            </tspan>
          ))}
        </text>
      ) : (
        <g stroke={INK} strokeOpacity="0.45" strokeWidth="2.2" strokeLinecap="round">
          <line x1={textX} y1={cy - 2.2} x2={textX + textW * 0.9} y2={cy - 2.2} />
          <line x1={textX + textW * 0.15} y1={cy + 3} x2={textX + textW * 0.75} y2={cy + 3} />
        </g>
      )}
    </g>
  );
}

/** A potted plant standing on y = `base` with its pot centred at `cx`. */
export function Plant({ cx, base, scale = 1 }: { cx: number; base: number; scale?: number }) {
  return (
    <g transform={`translate(${cx} ${base}) scale(${scale})`} stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
      <path d="M-6,-9 L6,-9 L4.5,0 L-4.5,0 Z" fill={POT} />
      <path d="M0,-9 C-9,-14 -10,-24 -6,-27 C-3,-21 -1,-16 0,-9 Z" fill={LEAF} />
      <path d="M0,-9 C9,-14 10,-24 6,-27 C3,-21 1,-16 0,-9 Z" fill={LEAF_DARK} />
      <path d="M0,-9 C-3,-17 -2,-26 0,-31 C2,-26 3,-17 0,-9 Z" fill={LEAF} />
    </g>
  );
}
