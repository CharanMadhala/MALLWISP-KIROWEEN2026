// Zod schemas for the Hollow Moon Mall dataset (roadmap I-03). The JSON schemas next to this file
// are generated from these by `npm run generate:schemas`. This module is plain TypeScript that
// Node 24 can run directly, so `scripts/` can import it without a build step.
import { z } from 'zod';

import { taxonomySchema } from '../../src/server/ai/taxonomy.ts';

export const FLOOR_IDS = ['LGF', 'UGF', 'FF', 'SF', 'TF'] as const;
export const LANDMARK_TYPES = [
  'LIFT',
  'ESC',
  'STAIR',
  'FSTAIR',
  'WC',
  'SEAT',
  'FOOD',
  'EXIT',
  'ENT',
  'ATRIUM',
  'BRIDGE',
  'P',
] as const;
export const CATEGORY_GROUPS = [
  'fashion',
  'footwear-sports',
  'accessories-jewellery',
  'beauty',
  'electronics',
  'home-gifts',
  'books-stationery',
  'toys-entertainment',
  'supermarket',
  'food-beverage',
  'services',
  'cinema',
] as const;

/** ID patterns from `mall-data.md` section 4. */
export const ID_PATTERNS = {
  mall: /^MALL-[A-Z0-9-]+$/,
  store: /^ST-(LGF|UGF|FF|SF|TF)-\d{3}$/,
  kiosk: /^KS-(LGF|UGF|FF|SF|TF)-\d{2}$/,
  landmark: /^LM-(LGF|UGF|FF|SF|TF)-(LIFT|ESC|STAIR|FSTAIR|WC|SEAT|FOOD|EXIT|ENT|ATRIUM|BRIDGE)-\d{2}$/,
  pillar: /^LM-(LGF|UGF|FF|SF|TF)-P-[A-H](?:[1-9]|1[0-4])$/,
  node: /^(LGF|UGF|FF|SF|TF)-N\d{3}$/,
  edge: /^E-(LGF|UGF|FF|SF|TF)-N\d{3}-(LGF|UGF|FF|SF|TF)-N\d{3}$/,
  connector: /^CN-(LIFT|ESC|STAIR)-\d{2}$/,
  product: /^PR-[A-Z]{3,6}-\d{4}$/,
  corridor: /^CR-(LGF|UGF|FF|SF|TF)-\d{2}$/,
  void: /^VD-(LGF|UGF|FF|SF|TF)-\d{2}$/,
  garden: /^GD-(LGF|UGF|FF|SF|TF)-\d{2}$/,
  fireCore: /^FC-(LGF|UGF|FF|SF|TF)-\d{2}$/,
  scenario: /^SC-[A-Z]+-\d{2}$/,
} as const;

/** Product ID code per category (`PR-{code}-{nnnn}`). Kept here so the taxonomy file stays as the AI layer expects. */
export const PRODUCT_CODE_BY_CATEGORY: Readonly<Record<string, string>> = {
  'footwear.running-shoes': 'SHOE',
  'footwear.formal-shoes': 'FSHOE',
  'footwear.casual-shoes': 'CSHOE',
  'footwear.sandals': 'SAND',
  'apparel.formal-shirts': 'SHIRT',
  'apparel.casual-shirts': 'CSHIRT',
  'apparel.ethnic-wear': 'ETHNIC',
  'apparel.kids-wear': 'KIDS',
  'gifts.birthday': 'GIFT',
  'decor.idols': 'IDOL',
  'decor.home-decor': 'DECOR',
  'accessories.watches': 'WATCH',
  'accessories.bags': 'BAG',
  'accessories.jewellery': 'JEWEL',
  'beauty.skincare': 'SKIN',
  'beauty.fragrance': 'SCENT',
  'electronics.accessories': 'ELEC',
  'electronics.speakers': 'SPKR',
  'toys.games': 'TOY',
  'books.stationery': 'BOOK',
};

const floorId = z.enum(FLOOR_IDS);
const provenance = z.enum(['layout-reference', 'created-demo', 'assumed']);
const approvalStatus = z.enum(['awaiting-owner-approval', 'approved']);
const num = z.number().finite();
const point = z.strictObject({ x: num, y: num });
const rect = z.strictObject({ x: num, y: num, w: num.positive(), h: num.positive() });
const text = z.string().min(1).max(200);

export const mallSchema = z.strictObject({
  schemaVersion: z.literal(1),
  id: z.string().regex(ID_PATTERNS.mall),
  name: text,
  slug: z.string().regex(/^[a-z0-9-]+$/),
  currency: z.literal('INR'),
  locale: z.literal('en-IN'),
  labels: z.strictObject({ prototypeData: text, demoPrice: text, schematicMap: text }),
  provenance,
  note: z.string().max(400),
});

export const floorsSchema = z.strictObject({
  schemaVersion: z.literal(1),
  mallId: z.string().regex(ID_PATTERNS.mall),
  extent: z.strictObject({ widthM: num.positive(), depthM: num.positive() }),
  heights: z.strictObject({ floorToFloorM: num.positive(), partitionWallM: num.positive(), shellWallM: num.positive() }),
  pillarGrid: z.strictObject({
    columns: z.array(z.string().regex(/^[A-H]$/)).length(8),
    rows: z.literal(14),
    originX: num,
    originY: num,
    spacingX: num.positive(),
    spacingY: num.positive(),
  }),
  floors: z.array(z.strictObject({ id: floorId, name: text, shortName: text, order: z.number().int().min(0) })).length(5),
});

const corridor = z.strictObject({
  id: z.string().regex(ID_PATTERNS.corridor),
  name: text,
  widthM: num.positive(),
  points: z.array(z.tuple([num, num])).min(2),
});

const unit = z.strictObject({
  id: z.string().regex(/^(ST-[A-Z]+-\d{3}|KS-[A-Z]+-\d{2})$/),
  rect,
  entrance: point,
});

const layoutLandmark = z.strictObject({
  id: z.string().regex(ID_PATTERNS.landmark),
  type: z.enum(LANDMARK_TYPES).exclude(['P']),
  name: text,
  at: point,
  rect: rect.optional(),
  aliases: z.array(text),
  description: z.string().min(1).max(300),
  provenance,
});

export const layoutSchema = z.strictObject({
  schemaVersion: z.literal(1),
  floor: floorId,
  corridors: z.array(corridor).min(1),
  voids: z.array(z.strictObject({ id: z.string().regex(ID_PATTERNS.void), rect })),
  gardens: z.array(z.strictObject({ id: z.string().regex(ID_PATTERNS.garden), name: text, rect })),
  fireCores: z.array(z.strictObject({ id: z.string().regex(ID_PATTERNS.fireCore), rect })),
  units: z.array(unit),
  landmarks: z.array(layoutLandmark),
  pillars: z.array(z.strictObject({ col: z.string().regex(/^[A-H]$/), row: z.number().int().min(1).max(14), at: point })),
});

export const storesSchema = z.strictObject({
  schemaVersion: z.literal(1),
  mallId: z.string().regex(ID_PATTERNS.mall),
  status: approvalStatus,
  statusNote: z.string().max(300),
  stores: z.array(
    z.strictObject({
      id: z.string().regex(/^(ST-[A-Z]+-\d{3}|KS-[A-Z]+-\d{2})$/),
      kind: z.enum(['store', 'kiosk']),
      name: text,
      floor: floorId,
      categoryGroup: z.enum(CATEGORY_GROUPS),
      description: z.string().min(1).max(300),
      keywords: z.array(text),
      facilityType: z.literal('refreshments').optional(),
      /** S12: a meal place, listed under "Restaurant" when adding an item or a navigation stop. */
      restaurant: z.literal(true).optional(),
      provenance,
    }),
  ),
});

export const categoriesSchema = taxonomySchema;

export const productsSchema = z.strictObject({
  schemaVersion: z.literal(1),
  mallId: z.string().regex(ID_PATTERNS.mall),
  status: approvalStatus,
  statusNote: z.string().max(300),
  products: z.array(
    z.strictObject({
      id: z.string().regex(ID_PATTERNS.product),
      name: text,
      brand: text,
      model: text.optional(),
      category: z.string(),
      subcategory: text.optional(),
      attributes: z.record(z.string(), z.string()),
      priceInr: z.number().int().positive(),
      priceMaxInr: z.number().int().positive().optional(),
      storeId: z.string(),
      floor: floorId,
      illustration: z.string().regex(/^[a-z0-9./-]+$/),
      keywords: z.array(text),
      provenance,
    }),
  ),
});

export const landmarksSchema = z.strictObject({
  schemaVersion: z.literal(1),
  generated: z.literal(true),
  landmarks: z.array(
    z.strictObject({
      id: z.string(),
      type: z.enum(LANDMARK_TYPES),
      name: text,
      floor: floorId,
      x: num,
      y: num,
      nodeId: z.string().regex(ID_PATTERNS.node),
      routable: z.boolean(),
      aliases: z.array(text),
      description: z.string().min(1).max(300),
      provenance,
    }),
  ),
});

/** Same shape as `GraphData` in `src/domain/routing/types.ts`. */
export const graphSchema = z.strictObject({
  floors: z.array(z.strictObject({ id: floorId, name: text, order: z.number().int().min(0) })),
  nodes: z.array(
    z.strictObject({
      id: z.string().regex(ID_PATTERNS.node),
      floor: floorId,
      x: num,
      y: num,
      kind: z.enum(['CORRIDOR', 'ENTRANCE', 'CONNECTOR', 'FACILITY', 'FIRE']),
    }),
  ),
  edges: z.array(
    z.strictObject({
      id: z.string().regex(ID_PATTERNS.edge),
      from: z.string(),
      to: z.string(),
      lengthM: num.positive(),
      corridorId: z.string().optional(),
    }),
  ),
  connectors: z.array(
    z.strictObject({ id: z.string().regex(ID_PATTERNS.connector), type: z.enum(['LIFT', 'ESC', 'STAIR']), from: z.string(), to: z.string() }),
  ),
  places: z.array(
    z.strictObject({
      id: z.string(),
      name: text,
      kind: z.enum(['store', 'facility']),
      facilityType: z.string().optional(),
      floor: floorId,
      x: num,
      y: num,
      nodeId: z.string().regex(ID_PATTERNS.node),
    }),
  ),
});

export const SCENARIO_KINDS = [
  'demo-journey',
  'pillar-start',
  'ambiguous-start',
  'multi-floor-route',
  'facility-stop',
  'unsupported-request',
  'duplicate-store-name',
  'disconnected-graph',
] as const;

export const scenariosSchema = z.strictObject({
  schemaVersion: z.literal(1),
  scenarios: z.array(
    z.strictObject({
      id: z.string().regex(ID_PATTERNS.scenario),
      kind: z.enum(SCENARIO_KINDS),
      title: text,
      description: z.string().min(1).max(400),
      input: z.string().max(400).optional(),
      startLandmarkId: z.string().optional(),
      stopIds: z.array(z.string()).optional(),
      landmarkIds: z.array(z.string()).optional(),
      storeIds: z.array(z.string()).optional(),
      categories: z.array(z.string()).optional(),
      preference: z.enum(['lift', 'escalator', 'stairs']).optional(),
      facilityType: z.string().optional(),
      fixture: z.string().optional(),
      expect: z.string().min(1).max(400),
    }),
  ),
});

export type Mall = z.infer<typeof mallSchema>;
export type FloorsFile = z.infer<typeof floorsSchema>;
export type Layout = z.infer<typeof layoutSchema>;
export type StoresFile = z.infer<typeof storesSchema>;
export type ProductsFile = z.infer<typeof productsSchema>;
export type LandmarksFile = z.infer<typeof landmarksSchema>;
export type GraphFile = z.infer<typeof graphSchema>;
export type ScenariosFile = z.infer<typeof scenariosSchema>;
export type Taxonomy = z.infer<typeof categoriesSchema>;
export type FloorId = (typeof FLOOR_IDS)[number];

/** File name (without folder) to schema, used by the validator and the JSON schema emitter. */
export const SCHEMA_REGISTRY = {
  mall: mallSchema,
  floors: floorsSchema,
  layout: layoutSchema,
  stores: storesSchema,
  categories: categoriesSchema,
  products: productsSchema,
  landmarks: landmarksSchema,
  graph: graphSchema,
  scenarios: scenariosSchema,
} as const;
