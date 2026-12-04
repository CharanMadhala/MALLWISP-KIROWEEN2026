import type { CSSProperties, ReactNode } from 'react';
import { ART_H, ART_INK, ART_W, FACILITY_ART } from './facility-art';
import type { ArtShape, FacilityArtKind } from './facility-art';
import styles from './FacilitySticker.module.css';

export type FacilityStickerSize = 'xs' | 'sm' | 'md' | 'lg';

const WIDTH: Readonly<Record<FacilityStickerSize, number>> = { xs: 28, sm: 48, md: 96, lg: 160 };

function Shape({ shape }: { shape: ArtShape }) {
  const common = { fill: shape.fill, stroke: (shape.sw ?? 2) > 0 ? ART_INK : 'none', strokeWidth: shape.sw ?? 2, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  if (shape.t === 'path') return <path d={shape.d} {...common} />;
  if (shape.t === 'circle') return <circle cx={shape.cx} cy={shape.cy} r={shape.r} {...common} />;
  return <rect x={shape.x} y={shape.y} width={shape.w} height={shape.h} rx={shape.r} {...common} />;
}

/**
 * S12: sticker art for a facility stop (washroom, seating, refreshments, restaurant), in the store-sticker style
 * with a hard ink offset shadow. Decorative: the text beside it always names the facility.
 */
export function FacilitySticker({ kind, size = 'md' }: { kind: FacilityArtKind; size?: FacilityStickerSize }): ReactNode {
  return (
    <span className={styles.sticker} style={{ '--w': `${String(WIDTH[size])}px` } as CSSProperties} aria-hidden="true" data-facility-art={kind}>
      <svg viewBox={`-2 -2 ${String(ART_W + 4)} ${String(ART_H + 4)}`} role="presentation" focusable="false">
        {FACILITY_ART[kind].map((shape, index) => (
          <Shape key={index} shape={shape} />
        ))}
      </svg>
    </span>
  );
}
