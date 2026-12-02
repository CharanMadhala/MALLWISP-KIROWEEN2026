import type { ReactElement } from 'react';
import { INK, LEAF, LEAF_DARK, POT } from './sticker-parts';
import type { DisplayKind } from './sticker-model';

/** Window display art. Drawn in a 60 x 26 box (origin top-left, shop floor at y = 26). `seed` rotates colours per store. */
const WOOD = '#B98A5E';
const CREAM = '#F3DDB0';
const VIOLET = '#5F4679';
const NIGHT = '#2B1F47';
const COLOURS = ['#E8A0BF', '#7FB3E6', '#FF9F4A', '#B7A4F5', '#9ED2C6', '#F3DDB0'];
const col = (seed: number, i: number): string => COLOURS[(seed + i) % COLOURS.length] ?? '#fff';
const line = { stroke: INK, strokeWidth: 1, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

function Shelf({ y, w = 60 }: { y: number; w?: number }) {
  return <rect x="0" y={y} width={w} height="1.8" fill={WOOD} {...line} />;
}

function Shoe({ x, y, c }: { x: number; y: number; c: string }) {
  return (
    <g transform={`translate(${x} ${y})`} {...line}>
      <path d="M0,0 L0,-5 Q4,-6.5 6.5,-3.5 L11,-2.5 Q12,-2 12,0 Z" fill={c} />
      <rect x="0" y="0" width="12" height="1.6" fill="#fff" />
      <path d="M3.5,-4.2 L6,-2.6" fill="none" strokeWidth="0.8" />
    </g>
  );
}

function Mannequin({ x, c, seed }: { x: number; c: string; seed: number }) {
  return (
    <g transform={`translate(${x} 0)`} {...line}>
      <line x1="0" y1="14" x2="0" y2="24" />
      <rect x="-4" y="24" width="8" height="1.8" fill={INK} />
      <circle cx="0" cy="4" r="2.4" fill={CREAM} />
      <path d="M-4.5,7.5 L4.5,7.5 L3.5,16 L-3.5,16 Z" fill={c} />
      {seed % 2 === 0 ? <path d="M-3.5,16 L-6,23 L6,23 L3.5,16 Z" fill={col(seed, 2)} /> : <path d="M-3.5,16 L-3.5,23 L-0.5,23 L0,17 L0.5,23 L3.5,23 L3.5,16 Z" fill={col(seed, 3)} />}
    </g>
  );
}

function Gadgets({ seed }: { seed: number }) {
  return (
    <g {...line}>
      <Shelf y={13} />
      {[6, 14, 22].map((x, i) => (
        <g key={x}>
          <rect x={x} y={5 + (i % 2)} width="5" height={8 - (i % 2)} rx="1" fill={NIGHT} />
          <rect x={x + 0.8} y={6 + (i % 2)} width="3.4" height="5" fill={col(seed, i)} strokeWidth="0.4" />
        </g>
      ))}
      <rect x="34" y="2" width="22" height="11" rx="1" fill={NIGHT} />
      <rect x="35.5" y="3.4" width="19" height="8" fill={col(seed, 4)} strokeWidth="0.4" />
      <path d="M43,13 h4 v-1 h-4z" fill={INK} />
      <path d="M4,26 L4,20 L18,20 L18,26 Z" fill="#fff" />
      <path d="M6,20 L7,14.5 L16,14.5 L17,20 Z" fill={NIGHT} />
      <path d="M2,26 L22,26" />
      <circle cx="30" cy="22" r="4" fill={VIOLET} />
      <circle cx="30" cy="22" r="1.6" fill={col(seed, 1)} strokeWidth="0.6" />
      <path d="M40,26 L40,19 Q47,13 54,19 L54,26" fill="none" strokeWidth="1.6" />
      <rect x="38" y="20" width="4" height="6" rx="1.5" fill={col(seed, 2)} />
      <rect x="52" y="20" width="4" height="6" rx="1.5" fill={col(seed, 2)} />
    </g>
  );
}

function Groceries({ seed }: { seed: number }) {
  return (
    <g {...line}>
      <Shelf y={11} />
      {[3, 9, 15].map((x, i) => (
        <rect key={x} x={x} y={3} width="5" height="8" rx="1" fill={col(seed, i)} />
      ))}
      <rect x="26" y="4" width="8" height="7" fill="#fff" />
      <rect x="38" y="2" width="18" height="9" rx="1" fill={col(seed, 3)} />
      <path d="M2,26 L4,16 L28,16 L30,26 Z" fill={CREAM} />
      {[7, 13, 19, 25].map((x, i) => (
        <circle key={x} cx={x} cy={14.5} r="3" fill={['#E5534B', '#FF9F4A', '#9CC58A', '#E6C86E'][i] ?? '#fff'} />
      ))}
      <path d="M36,26 L38,16 L58,16 L60,26 Z" fill={WOOD} />
      <path d="M40,16 Q48,4 56,16" fill="none" strokeWidth="1.6" />
    </g>
  );
}

function Beauty({ seed }: { seed: number }) {
  return (
    <g {...line}>
      <Shelf y={11} w={38} />
      <Shelf y={20} w={38} />
      {[3, 9, 15, 21, 27].map((x, i) => (
        <rect key={x} x={x} y={(i % 2 === 0 ? 3 : 5)} width="4.5" height={i % 2 === 0 ? 8 : 6} rx="1.6" fill={col(seed, i)} />
      ))}
      {[4, 12, 20].map((x, i) => (
        <g key={x}>
          <rect x={x} y="15" width="3" height="5" fill="#fff" />
          <path d={`M${x},15 L${x + 1.5},11.5 L${x + 3},15`} fill={col(seed, i + 2)} />
        </g>
      ))}
      <circle cx="30" cy="17" r="3" fill={col(seed, 4)} />
      <circle cx="49" cy="12" r="9" fill="#fff" strokeWidth="1.6" />
      <circle cx="49" cy="12" r="6.4" fill="#CFE3F5" strokeWidth="0.6" />
      <path d="M45,10 L48,7" stroke="#fff" fill="none" />
      <rect x="47.5" y="21" width="3" height="5" fill={WOOD} />
    </g>
  );
}

function Glasses({ seed }: { seed: number }) {
  const pair = (x: number, y: number, c: string) => (
    <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
      <circle cx="3.2" cy="0" r="3.2" fill="#CFE3F5" stroke={c} strokeWidth="1.4" />
      <circle cx="11.2" cy="0" r="3.2" fill="#CFE3F5" stroke={c} strokeWidth="1.4" />
      <path d="M6.4,-0.5 Q7.2,-1.6 8,-0.5" fill="none" stroke={c} strokeWidth="1.2" />
    </g>
  );
  return (
    <g {...line}>
      <Shelf y={10} w={42} />
      <Shelf y={19} w={42} />
      {pair(4, 6, INK)}
      {pair(22, 6, VIOLET)}
      {pair(4, 15, col(seed, 0))}
      {pair(22, 15, INK)}
      <ellipse cx="51" cy="14" rx="7" ry="10" fill="#fff" strokeWidth="1.6" />
      <ellipse cx="51" cy="14" rx="4.8" ry="7.8" fill="#CFE3F5" strokeWidth="0.5" />
      <path d="M2,26 L40,26" />
      <path d="M26,26 l3,-4 h5 l3,4" fill={col(seed, 2)} />
    </g>
  );
}

function Home({ seed }: { seed: number }) {
  return (
    <g {...line}>
      <Shelf y={11} />
      <Shelf y={21} />
      <path d="M5,11 Q1,6 5,3 L7,3 Q11,6 7,11 Z" fill={col(seed, 0)} />
      <path d="M17,11 L19,4 L27,4 L29,11 Z" fill={col(seed, 1)} />
      <line x1="23" y1="11" x2="23" y2="4" />
      <rect x="36" y="3" width="9" height="8" fill="#fff" />
      <rect x="37.5" y="4.5" width="6" height="5" fill={col(seed, 2)} strokeWidth="0.4" />
      <rect x="49" y="5" width="7" height="6" rx="1.2" fill={col(seed, 3)} />
      <rect x="3" y="14" width="9" height="7" rx="1.5" fill={col(seed, 4)} />
      <path d="M18,21 L19.5,15 L26,15 L27.5,21 Z" fill={POT} />
      <path d="M22.7,15 C18,12 20,8 22.7,7 C25,9 27,12 22.7,15" fill={LEAF} />
      <path d="M22.7,15 C27,12 28,9 25,8" fill="none" stroke={LEAF_DARK} />
      <rect x="34" y="14" width="22" height="12" rx="2" fill={col(seed, 5)} />
      <path d="M36,14 L36,26 M54,14 L54,26" strokeWidth="0.6" />
    </g>
  );
}

function Cafe({ seed }: { seed: number }) {
  const cup = (x: number, c: string) => (
    <g key={x} transform={`translate(${x} 0)`}>
      <path d="M0,15 L5,15 L4.2,21 L0.8,21 Z" fill={c} />
      <path d="M5,16 q2.5,0.5 0,3" fill="none" />
      <path d="M1.6,13 q-1,-1.5 0,-3 M3.4,13 q-1,-1.5 0,-3" fill="none" strokeWidth="0.7" />
    </g>
  );
  return (
    <g {...line}>
      <rect x="35" y="1.5" width="23" height="14" rx="1.2" fill={NIGHT} strokeWidth="1.6" />
      <path d="M38,6 h10 M38,9.5 h14 M38,13 h8" stroke="#F4F0FF" strokeWidth="1" opacity="0.9" />
      <path d="M52,5 l1.2,-1.8 l1.2,1.8 l-1.2,1.8 Z" fill={col(seed, 0)} strokeWidth="0.5" />
      <rect x="0" y="21" width="60" height="5" fill={WOOD} />
      {cup(4, '#fff')}
      {cup(13, col(seed, 1))}
      {cup(22, '#fff')}
      <path d="M32,21 A8,8 0 0 1 48,21 Z" fill="#fff" opacity="0.85" />
      <circle cx="37" cy="19" r="2.2" fill="#D9A066" />
      <circle cx="43" cy="19" r="2.2" fill={col(seed, 2)} />
      <path d="M50,21 L51,17 L57,17 L58,21 Z" fill="#fff" />
    </g>
  );
}

function Jewels({ seed }: { seed: number }) {
  const gem = (x: number, y: number, c: string) => <path key={`${x}-${y}`} d={`M${x},${y} l2.4,-3 h3.2 l2.4,3 l-4,5 Z`} fill={c} />;
  return (
    <g {...line}>
      <rect x="0" y="0" width="60" height="26" fill={NIGHT} stroke="none" opacity="0.55" />
      <rect x="5" y="17" width="12" height="9" fill="#fff" />
      <rect x="24" y="12" width="12" height="14" fill="#fff" />
      <rect x="43" y="19" width="12" height="7" fill="#fff" />
      {gem(7, 14, col(seed, 0))}
      {gem(26, 9, '#CFE3F5')}
      <circle cx="49" cy="16" r="2.6" fill="none" stroke="#F3DDB0" strokeWidth="1.6" />
      <circle cx="49" cy="13.4" r="1.2" fill={col(seed, 1)} strokeWidth="0.6" />
      <path d="M12,3 Q30,13 48,3" fill="none" stroke="#F3DDB0" strokeWidth="1.2" />
      <path d="M29,8 l1,1.5 l-1,1.5 l-1,-1.5 Z" fill={col(seed, 2)} strokeWidth="0.6" />
    </g>
  );
}

function Shoes({ seed }: { seed: number }) {
  return (
    <g {...line}>
      <Shelf y={10} />
      <Shelf y={19} />
      {[3, 17, 31, 45].map((x, i) => (
        <Shoe key={`a${x}`} x={x} y={10} c={col(seed, i)} />
      ))}
      {[8, 24, 40].map((x, i) => (
        <Shoe key={`b${x}`} x={x} y={19} c={col(seed, i + 3)} />
      ))}
      <rect x="2" y="21" width="9" height="5" fill={CREAM} />
      <rect x="49" y="21" width="9" height="5" fill={col(seed, 2)} />
    </g>
  );
}

function Books({ seed }: { seed: number }) {
  const spines = (y: number, x0: number) =>
    Array.from({ length: 9 }, (_, i) => (
      <rect key={`${y}-${i}`} x={x0 + i * 4.4} y={y - 7 - ((i * 7 + seed) % 3)} width="3.8" height={7 + ((i * 7 + seed) % 3)} fill={col(seed, i)} />
    ));
  return (
    <g {...line}>
      <Shelf y={10} w={46} />
      <Shelf y={20} w={46} />
      {spines(10, 3)}
      {spines(20, 3)}
      <rect x="49" y="16" width="9" height="3" fill={col(seed, 1)} />
      <rect x="50" y="19" width="8" height="3" fill={col(seed, 4)} />
      <rect x="49" y="22" width="9" height="4" fill={col(seed, 2)} />
      <path d="M50,5 L52,-1 M54,5 L55,0" strokeWidth="1.4" />
    </g>
  );
}

function Cinema({ seed }: { seed: number }) {
  const poster = (x: number, c: string) => (
    <g key={x}>
      <rect x={x} y="2" width="12" height="17" fill={c} strokeWidth="1.4" />
      <circle cx={x + 6} cy="8" r="3" fill="#FFF1CC" strokeWidth="0.6" />
      <path d={`M${x + 2},16 h8`} strokeWidth="1" />
    </g>
  );
  return (
    <g {...line}>
      <rect x="0" y="0" width="60" height="26" fill={NIGHT} stroke="none" opacity="0.7" />
      {poster(4, col(seed, 0))}
      {poster(20, col(seed, 3))}
      <path d="M40,26 L38.5,13 L53,13 L51.5,26 Z" fill="#fff" />
      {[40.5, 44.5, 48.5].map((x) => (
        <path key={x} d={`M${x},26 L${x - 0.6},13 L${x + 1.6},13 L${x + 2},26 Z`} fill="#E5534B" strokeWidth="0.5" />
      ))}
      {[40, 45, 50].map((x, i) => (
        <circle key={x} cx={x} cy={12 - (i % 2)} r="2.6" fill="#FFF1CC" />
      ))}
    </g>
  );
}

function Toys({ seed }: { seed: number }) {
  return (
    <g {...line}>
      <Shelf y={12} w={26} />
      <circle cx="8" cy="7" r="3" fill={col(seed, 0)} />
      <circle cx="13" cy="7" r="3" fill={col(seed, 1)} />
      <rect x="17" y="3" width="6" height="9" fill={col(seed, 2)} />
      <circle cx="40" cy="12" r="5.5" fill={CREAM} />
      <circle cx="35.6" cy="7.4" r="2.2" fill={CREAM} />
      <circle cx="44.4" cy="7.4" r="2.2" fill={CREAM} />
      <circle cx="40" cy="22" r="7" fill={CREAM} />
      <circle cx="38.2" cy="11" r="0.7" fill={INK} />
      <circle cx="41.8" cy="11" r="0.7" fill={INK} />
      <rect x="3" y="20" width="6" height="6" fill={col(seed, 3)} />
      <rect x="9" y="20" width="6" height="6" fill={col(seed, 4)} />
      <rect x="6" y="14" width="6" height="6" fill={col(seed, 5)} />
      <circle cx="21" cy="22.5" r="3.5" fill={col(seed, 1)} />
      <rect x="50" y="17" width="9" height="5" fill={col(seed, 2)} />
      <circle cx="52" cy="23.5" r="2" fill={INK} />
      <circle cx="57" cy="23.5" r="2" fill={INK} />
    </g>
  );
}

/** The display drawn inside the window for a category display kind. */
export function WindowDisplay({ kind, seed }: { kind: DisplayKind; seed: number }): ReactElement {
  switch (kind) {
    case 'gadgets':
      return <Gadgets seed={seed} />;
    case 'groceries':
      return <Groceries seed={seed} />;
    case 'beauty':
      return <Beauty seed={seed} />;
    case 'glasses':
      return <Glasses seed={seed} />;
    case 'home':
      return <Home seed={seed} />;
    case 'cafe':
      return <Cafe seed={seed} />;
    case 'mannequins':
      return (
        <g>
          {[10, 30, 50].map((x, i) => (
            <Mannequin key={x} x={x} c={col(seed, i)} seed={seed + i} />
          ))}
        </g>
      );
    case 'jewels':
      return <Jewels seed={seed} />;
    case 'shoes':
      return <Shoes seed={seed} />;
    case 'books':
      return <Books seed={seed} />;
    case 'cinema':
      return <Cinema seed={seed} />;
    case 'toys':
      return <Toys seed={seed} />;
  }
}
