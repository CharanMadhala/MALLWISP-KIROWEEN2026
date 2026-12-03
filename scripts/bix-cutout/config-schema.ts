// Shape and rules of the Bix crop config (design.md section 4). The config file is the only place that names crops.
import { z } from 'zod';

export const POSE_NAMES = [
  'friendly-wave',
  'flying-wave',
  'thinking',
  'flying',
  'confused',
  'celebrating',
  'pointing',
  'resting',
  // Brand asset (S11, I-18): Bix's face for the logo tile. Not an expression; kept out of BIX_MANIFEST.
  'face',
] as const;

export type PoseName = (typeof POSE_NAMES)[number];

const rectSchema = z.object({
  x: z.number().int().min(0),
  y: z.number().int().min(0),
  w: z.number().int().positive(),
  h: z.number().int().positive(),
});

const eraseSchema = rectSchema.extend({ shape: z.enum(['rect', 'ellipse']) });

const seedSchema = z.object({ x: z.number().int().min(0), y: z.number().int().min(0) });

const sizeSchema = z.union([z.number().int().positive(), z.literal('native')]);

export const matteSchema = z
  .object({
    /** Colour distance at or below which a pixel next to the background starts to fade. */
    tLow: z.number().positive(),
    /** Colour distance at or above which a pixel is fully opaque (and below which it can be background). */
    tHigh: z.number().positive(),
  })
  .refine((m) => m.tLow < m.tHigh, { message: 'tLow must be smaller than tHigh' });

export const poseSchema = z.object({
  pose: z.enum(POSE_NAMES),
  source: z.string().min(1),
  crop: rectSchema,
  erase: z.array(eraseSchema).default([]),
  patches: z.array(rectSchema).default([]),
  seeds: z.array(seedSchema).default([]),
  keep: z.enum(['largest', 'all']).default('largest'),
  matte: matteSchema.optional(),
  /** Treat light, nearly colourless pixels reached by the fill as background (soft grey ground shadows). */
  neutral: z.object({ maxSpread: z.number().min(0), minLuma: z.number().min(0).max(255) }).optional(),
  /** Open enclosed pure-background areas (white seen through glasses) of at least `minArea` pixels. */
  holes: z.object({ maxDist: z.number().positive(), minArea: z.number().int().positive() }).optional(),
  /** Pixels of edge colour to rebuild from the interior, removing a pale rim (needed on night backgrounds). */
  edgeClean: z.number().int().min(0).max(4).default(0),
  /** Pose is meant to be shown on night (Welcome and Planning only, owner decision 1 December 2026). */
  nightCandidate: z.boolean().default(false),
  /** pose sprites go to BIX_MANIFEST; rand assets (the logo face) go to brand-mark.ts only. */
  role: z.enum(['pose', 'brand']).default('pose'),
  sizes: z.array(sizeSchema).min(1),
  alt: z.string().min(1),
  meaning: z.string().min(1),
});

export const cutoutConfigSchema = z
  .object({
    version: z.literal(1),
    originalsDir: z.string().min(1),
    outDir: z.string().min(1),
    matte: matteSchema,
    poses: z.array(poseSchema).min(1),
  })
  .superRefine((cfg, ctx) => {
    const seen = new Set<string>();
    cfg.poses.forEach((p, i) => {
      if (seen.has(p.pose)) {
        ctx.addIssue({ code: 'custom', path: ['poses', i, 'pose'], message: `duplicate pose "${p.pose}"` });
      }
      seen.add(p.pose);
      const sizes = new Set<string>();
      p.sizes.forEach((s, j) => {
        if (sizes.has(String(s))) {
          ctx.addIssue({ code: 'custom', path: ['poses', i, 'sizes', j], message: `duplicate size ${String(s)}` });
        }
        sizes.add(String(s));
      });
    });
  });

export type CutoutConfig = z.infer<typeof cutoutConfigSchema>;
export type PoseConfig = z.infer<typeof poseSchema>;
export type Rect = z.infer<typeof rectSchema>;
export type EraseShape = z.infer<typeof eraseSchema>;

/** Parses a config object. Throws with every issue listed. */
export function parseConfig(value: unknown): CutoutConfig {
  const result = cutoutConfigSchema.safeParse(value);
  if (!result.success) {
    const issues = result.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`).join('; ');
    throw new Error(`bix-cutout config is invalid: ${issues}`);
  }
  return result.data;
}

/** Throws when a rectangle falls outside an image of the given size. */
export function assertInside(label: string, rect: Rect, width: number, height: number): void {
  if (rect.x + rect.w > width || rect.y + rect.h > height) {
    throw new Error(
      `${label}: box ${rect.x},${rect.y} ${rect.w}x${rect.h} falls outside the source (${width}x${height})`,
    );
  }
}
