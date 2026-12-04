// Canvas textures for labels and markers, created once and cached. Text is drawn with the self-hosted Inter.
import { CanvasTexture, SRGBColorSpace } from 'three';

import type { FacilityKind } from '../geometry';
import { MAP_COLOURS } from '../map-colours';
import { FACILITY_ICONS, FACILITY_LABELS } from './facility-icons';
import type { IconNode } from './facility-icons';
import { drawFacilityArt } from '../../../../ui/FacilitySticker/facility-art';
import type { FacilityArtKind } from '../../../../ui/FacilitySticker/facility-art';

/** Map marker kinds drawn with the facility sticker art (S12). */
const MARKER_ART: Partial<Record<FacilityKind, FacilityArtKind>> = { toilets: 'washroom', seating: 'seating', food: 'refreshments' };

export interface LabelTexture {
  texture: CanvasTexture;
  /** Width divided by height. */
  aspect: number;
}

const cache = new Map<string, LabelTexture>();
const SCALE = 2;
const FONT = (px: number, weight = 600) => `${weight} ${px * SCALE}px Inter, system-ui, sans-serif`;

export function disposeTextures(): void {
  for (const { texture } of cache.values()) texture.dispose();
  cache.clear();
}

function finish(canvas: HTMLCanvasElement): LabelTexture {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return { texture, aspect: canvas.width / canvas.height };
}

function makeCanvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w);
  canvas.height = Math.ceil(h);
  const ctx = canvas.getContext('2d');
  if (ctx === null) throw new Error('2D canvas is unavailable.');
  return { canvas, ctx };
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function num(value: string | number | undefined, fallback = 0): number {
  return value === undefined ? fallback : Number(value);
}

/** Draws Lucide icon nodes (24 x 24 grid, 2px stroke) onto a canvas. */
export function drawIconNode(ctx: CanvasRenderingContext2D, node: IconNode, x: number, y: number, size: number, colour: string): void {
  const k = size / 24;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [tag, a] of node) {
    if (tag === 'path') {
      ctx.stroke(new Path2D(String(a['d'])));
    } else if (tag === 'circle') {
      ctx.beginPath();
      ctx.arc(num(a['cx']), num(a['cy']), num(a['r']), 0, Math.PI * 2);
      ctx.stroke();
    } else if (tag === 'rect') {
      roundRect(ctx, num(a['x']), num(a['y']), num(a['width']), num(a['height']), num(a['rx'], 0));
      ctx.stroke();
    } else if (tag === 'line') {
      ctx.beginPath();
      ctx.moveTo(num(a['x1']), num(a['y1']));
      ctx.lineTo(num(a['x2']), num(a['y2']));
      ctx.stroke();
    } else if (tag === 'polyline' || tag === 'polygon') {
      const pts = String(a['points']).trim().split(/[\s,]+/).map(Number);
      ctx.beginPath();
      for (let i = 0; i + 1 < pts.length; i += 2) {
        if (i === 0) ctx.moveTo(pts[i] ?? 0, pts[i + 1] ?? 0);
        else ctx.lineTo(pts[i] ?? 0, pts[i + 1] ?? 0);
      }
      if (tag === 'polygon') ctx.closePath();
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Store board: mixed-case name on the category colour with an ink outline. */
export function storeLabelTexture(text: string, fill: string, selected: boolean): LabelTexture {
  const key = `store|${text}|${fill}|${selected}`;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const probe = makeCanvas(8, 8).ctx;
  probe.font = FONT(selected ? 30 : 26, 600);
  const pad = 14 * SCALE;
  const w = probe.measureText(text).width + pad * 2;
  const h = (selected ? 48 : 42) * SCALE;
  const { canvas, ctx } = makeCanvas(w + 8, h + 8);
  roundRect(ctx, 4, 4, w, h, 12 * SCALE);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = (selected ? 4 : 3) * 1.5;
  ctx.strokeStyle = MAP_COLOURS.ink;
  ctx.stroke();
  ctx.font = FONT(selected ? 30 : 26, 600);
  ctx.fillStyle = MAP_COLOURS.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 4 + w / 2, 4 + h / 2 + 1);
  const made = finish(canvas);
  cache.set(key, made);
  return made;
}

/** Facility marker: Lucide glyph above a text label, so the symbol never carries meaning alone. */
export function facilityTexture(kind: FacilityKind): LabelTexture {
  const key = `facility|${kind}`;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const safety = kind === 'fire-exit';
  const w = 110 * SCALE;
  const h = 128 * SCALE;
  const { canvas, ctx } = makeCanvas(w, h);
  const colour = safety ? MAP_COLOURS.error : MAP_COLOURS.ink;
  roundRect(ctx, 4, 4, w - 8, h - 8, 18 * SCALE);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = colour;
  if (safety) ctx.setLineDash([16, 10]);
  ctx.stroke();
  ctx.setLineDash([]);
  // S12: toilets, seating and food use the facility sticker art; lifts, stairs, entrances and fire exits keep the glyph.
  const art = MARKER_ART[kind];
  if (art !== undefined) {
    const artW = 90 * SCALE;
    drawFacilityArt(ctx, art, (w - artW) / 2, 16 * SCALE, artW);
  } else {
    const icon = 52 * SCALE;
    drawIconNode(ctx, FACILITY_ICONS[kind], (w - icon) / 2, 14 * SCALE, icon, colour);
  }
  ctx.font = FONT(19, 700);
  ctx.fillStyle = colour;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(FACILITY_LABELS[kind], w / 2, h - 24 * SCALE);
  const made = finish(canvas);
  cache.set(key, made);
  return made;
}

/**
 * Bix map marker: the approved sprite inside a route-colour ring on a primary-soft disc. The sprite file is drawn, never a
 * Bix built from shapes (bix.md section 4). Rejects when the file cannot load, so the caller shows the fallback disc.
 */
export function bixSpriteTexture(url: string): Promise<LabelTexture> {
  const key = `bix-sprite|${url}`;
  const hit = cache.get(key);
  if (hit !== undefined) return Promise.resolve(hit);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const s = 128 * SCALE;
      const { canvas, ctx } = makeCanvas(s, s);
      const r = s / 2 - 8;
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, r, 0, Math.PI * 2);
      // primary-soft: the dark violet fur reads clearly against it (night disc was too low in contrast)
      ctx.fillStyle = '#E6DEFF';
      ctx.fill();
      ctx.save();
      ctx.clip();
      const inner = r * 2 * 0.9;
      const k = Math.min(inner / img.naturalWidth, inner / img.naturalHeight);
      const w = img.naturalWidth * k;
      const h = img.naturalHeight * k;
      ctx.drawImage(img, (s - w) / 2, (s - h) / 2 + r * 0.04, w, h);
      ctx.restore();
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, r, 0, Math.PI * 2);
      ctx.lineWidth = 12;
      ctx.strokeStyle = MAP_COLOURS.route;
      ctx.stroke();
      const made = finish(canvas);
      cache.set(key, made);
      resolve(made);
    };
    img.onerror = () => reject(new Error('Bix sprite failed to load.'));
    img.src = url;
  });
}

/** Runtime fallback only: a labelled disc shown when the sprite file cannot load, so the position is never lost. */
export function bixPlaceholderTexture(): LabelTexture {
  const hit = cache.get('bix');
  if (hit !== undefined) return hit;
  const s = 120 * SCALE;
  const { canvas, ctx } = makeCanvas(s, s);
  ctx.beginPath();
  ctx.arc(s / 2, s / 2, s / 2 - 8, 0, Math.PI * 2);
  ctx.fillStyle = MAP_COLOURS.bixViolet;
  ctx.fill();
  ctx.lineWidth = 12;
  ctx.strokeStyle = MAP_COLOURS.route;
  ctx.stroke();
  ctx.font = FONT(44, 700);
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Bix', s / 2, s / 2 + 2);
  const made = finish(canvas);
  cache.set('bix', made);
  return made;
}

/** Destination or start pill with a short text (for example "Stop 1" or "Start"). */
export function pinTexture(text: string, kind: 'destination' | 'start'): LabelTexture {
  const key = `pin|${kind}|${text}`;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const probe = makeCanvas(8, 8).ctx;
  probe.font = FONT(28, 700);
  const w = probe.measureText(text).width + 40 * SCALE;
  const h = 48 * SCALE;
  const { canvas, ctx } = makeCanvas(w + 8, h + 8);
  roundRect(ctx, 4, 4, w, h, h / 2);
  ctx.fillStyle = kind === 'destination' ? MAP_COLOURS.selected : MAP_COLOURS.route;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = MAP_COLOURS.ink;
  ctx.stroke();
  ctx.font = FONT(28, 700);
  ctx.fillStyle = MAP_COLOURS.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 4 + w / 2, 4 + h / 2 + 1);
  const made = finish(canvas);
  cache.set(key, made);
  return made;
}

/** Plain white pill with ink text (route connector labels). */
export function pillTexture(text: string): LabelTexture {
  const key = `pill|${text}`;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const probe = makeCanvas(8, 8).ctx;
  probe.font = FONT(24, 600);
  const w = probe.measureText(text).width + 32 * SCALE;
  const h = 40 * SCALE;
  const { canvas, ctx } = makeCanvas(w + 8, h + 8);
  roundRect(ctx, 4, 4, w, h, h / 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = MAP_COLOURS.ink;
  ctx.stroke();
  ctx.font = FONT(24, 600);
  ctx.fillStyle = MAP_COLOURS.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 4 + w / 2, 4 + h / 2 + 1);
  const made = finish(canvas);
  cache.set(key, made);
  return made;
}
