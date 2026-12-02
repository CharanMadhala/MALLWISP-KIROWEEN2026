import { StickerFrame } from './StickerFrame';
import { Plant, SignContent, signPath, INK } from './sticker-parts';
import { ACCENTS, stickerCategory, storeVariety, WALLS } from './sticker-model';
import type { StickerProps } from './sticker-types';

/** Option 1: flat shopfront (design-system-screens.md section 5): sign board, door and window blocks, optional awning and plants. */
export function FlatSticker({ storeId, name, group, size = 'md' }: StickerProps) {
  const v = storeVariety(storeId);
  const cat = stickerCategory(group).colour;
  const accent = ACCENTS[v.accent] ?? '#B7A4F5';
  const wall = WALLS[v.wall] ?? '#FAF7F2';
  const nameOnSign = size !== 'sm';
  const doorX = v.doorSide === 'left' ? 24 : 100;
  const winX = v.doorSide === 'left' ? 62 : 24;
  const awning = v.awning !== 'none';
  const sw = 120 / v.stripes;
  return (
    <StickerFrame style="flat" size={size} name={name} group={group} nameOnSign={nameOnSign}>
      <svg viewBox="0 0 160 124" role="presentation" focusable="false">
        <rect x="18" y="40" width="124" height="68" fill={wall} stroke={INK} strokeWidth="2" />
        <path d={signPath(v.sign, 14, 8, 132, 32)} fill={cat} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <SignContent name={name} group={group} x={14} y={8} w={132} h={32} showName={nameOnSign} maxFont={13} />
        {awning && (
          <g stroke={INK} strokeWidth="1.5">
            {Array.from({ length: v.stripes }, (_, i) => (
              <rect key={i} x={20 + i * sw} y="40" width={sw} height="12" fill={i % 2 === 0 ? accent : '#fff'} />
            ))}
          </g>
        )}
        <rect x={winX} y={awning ? 58 : 50} width="52" height={awning ? 36 : 44} fill="#FFF1CC" stroke={INK} strokeWidth="2" />
        <path d={`M${winX + 10},${awning ? 94 : 94} L${winX + 24},${awning ? 58 : 50} L${winX + 32},${awning ? 58 : 50} L${winX + 18},94 Z`} fill="#fff" opacity="0.5" />
        <rect x={doorX} y="52" width="30" height="56" fill={accent} stroke={INK} strokeWidth="2" />
        <rect x={doorX + 5} y="58" width="20" height="26" fill="#FFF1CC" stroke={INK} strokeWidth="1.5" />
        <circle cx={doorX + 24} cy="88" r="1.8" fill={INK} />
        <rect x="8" y="108" width="144" height="5" fill={INK} />
        {(v.plant === 'left' || v.plant === 'both') && <Plant cx={10} base={108} scale={0.9} />}
        {(v.plant === 'right' || v.plant === 'both') && <Plant cx={150} base={108} scale={0.9} />}
      </svg>
    </StickerFrame>
  );
}
