// One-off authoring tool for the PROPOSED Hollow Moon Mall dataset (roadmap I-03, sprint S1).
// It writes the authored source files (mall, floors, layouts, stores, categories, products,
// scenarios) and the roster proposal document. The graph and landmarks are NOT written here: run
// `npm run generate:graph` for those. After the owner approves the roster, the JSON files become the
// source of truth and this tool is retired (decision 0015). Run: node scripts/author-data/index.mjs
// APPROVED 1 Dec 2026 and kept as history only. Do NOT rerun: it overwrites the approved JSON files and resets their status.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

import { PRODUCT_CODE_BY_CATEGORY } from '../../data/schemas/index.ts';
import { MALL_DIR, REPO_ROOT, writeText } from '../lib/dataset-io.ts';
import { formatJson } from '../lib/json-format.ts';
import { TAXONOMY, buildProducts } from './catalogue.mjs';
import {
  EXTENT, FIRE_CORES, GRID, corridorsFor, kioskGeometry, landmarksFor, pillarsFor, unitGeometry, voidsFor,
} from './layout.mjs';
import { KIOSKS, STORES } from './roster.mjs';

const FLOORS = [
  ['LGF', 'Lower Ground Floor', 'Lower Ground', 0],
  ['UGF', 'Upper Ground Floor', 'Upper Ground', 1],
  ['FF', 'First Floor', 'First', 2],
  ['SF', 'Second Floor', 'Second', 3],
  ['TF', 'Third Floor', 'Third', 4],
];
const MALL_ID = 'MALL-HOLLOW-MOON';
const STATUS_NOTE = 'PROPOSED by Kiro in sprint S1. Awaiting owner approval; see docs/data/s1-roster-proposal.md.';
const pad = (n, w) => String(n).padStart(w, '0');

mkdirSync(join(MALL_DIR, 'layout'), { recursive: true });
mkdirSync(join(REPO_ROOT, 'docs', 'data'), { recursive: true });
const out = (name, value) => writeText(join(MALL_DIR, name), formatJson(value));

out('mall.json', {
  schemaVersion: 1,
  id: MALL_ID,
  name: 'Hollow Moon Mall',
  slug: 'hollow-moon',
  currency: 'INR',
  locale: 'en-IN',
  labels: {
    prototypeData: 'Prototype data, not affiliated with any real mall or brand',
    demoPrice: 'Demo price',
    schematicMap: 'Schematic map, not an official floor plan',
  },
  provenance: 'created-demo',
  note: 'Fictional mall. The floor layout is inspired by a reference mall plan and is not a copy.',
});

out('floors.json', {
  schemaVersion: 1,
  mallId: MALL_ID,
  extent: EXTENT,
  heights: { floorToFloorM: 5, partitionWallM: 3, shellWallM: 4 },
  pillarGrid: { columns: GRID.columns, rows: 14, originX: GRID.originX, originY: GRID.originY, spacingX: GRID.spacingX, spacingY: GRID.spacingY },
  floors: FLOORS.map(([id, name, shortName, order]) => ({ id, name, shortName, order })),
});

// Stores, kiosks, layouts.
const stores = [];
const storeIds = new Map();
const layouts = {};
for (const [floor] of FLOORS) {
  const units = [];
  (STORES[floor] ?? []).forEach(([name, group, space, provenance, description, keywords], i) => {
    const id = `ST-${floor}-${pad(i + 1, 3)}`;
    const g = unitGeometry(space);
    units.push({ id, rect: g.rect, entrance: g.entrance, space });
    stores.push({ id, kind: 'store', name, floor, categoryGroup: group, description, keywords, ...(group === 'food-beverage' ? { facilityType: 'refreshments' } : {}), provenance });
    storeIds.set(`${floor}:${name}`, id);
  });
  (KIOSKS[floor] ?? []).forEach(([name, group, spot, provenance, description, keywords], i) => {
    const id = `KS-${floor}-${pad(i + 1, 2)}`;
    const g = kioskGeometry(spot);
    units.push({ id, rect: g.rect, entrance: g.entrance, space: spot });
    stores.push({ id, kind: 'kiosk', name, floor, categoryGroup: group, description, keywords, ...(group === 'food-beverage' ? { facilityType: 'refreshments' } : {}), provenance });
    storeIds.set(`${floor}:${name}`, id);
  });
  const { voids, gardens } = voidsFor(floor);
  const layout = {
    schemaVersion: 1,
    floor,
    corridors: corridorsFor(floor),
    voids,
    gardens,
    fireCores: FIRE_CORES(floor),
    units: units.map(({ id, rect, entrance }) => ({ id, rect, entrance })),
    landmarks: landmarksFor(floor),
    pillars: [],
  };
  layout.pillars = pillarsFor(layout);
  layouts[floor] = { layout, spaces: Object.fromEntries(units.map((u) => [u.id, u.space])) };
  out(`layout/${floor}.json`, layout);
}

out('stores.json', { schemaVersion: 1, mallId: MALL_ID, status: 'awaiting-owner-approval', statusNote: STATUS_NOTE, stores });
out('categories.json', {
  schemaVersion: 1,
  mallId: MALL_ID,
  note: 'PROPOSED taxonomy. Awaiting owner approval. Single list of category IDs the AI layer may use.',
  categories: TAXONOMY,
});

const storeId = (name, floor) => {
  const id = storeIds.get(`${floor}:${name}`);
  if (id === undefined) throw new Error(`Unknown store ${name} on ${floor}`);
  return id;
};
const products = buildProducts(storeId, PRODUCT_CODE_BY_CATEGORY);
out('products.json', { schemaVersion: 1, mallId: MALL_ID, status: 'awaiting-owner-approval', statusNote: STATUS_NOTE, products });

// Scenarios.
const nike = storeId('Nike Store', 'FF');
const shirts = storeId('Van Heusen', 'FF');
const gifts = storeId('Gift Garden', 'SF');
out('scenarios.json', {
  schemaVersion: 1,
  scenarios: [
    {
      id: 'SC-DEMO-01',
      kind: 'demo-journey',
      title: 'Fixed demo journey',
      description: 'The demo prompt from product.md screen 2: running shoes, a formal office shirt and a birthday gift, then a three-store route.',
      input: 'I need running shoes under ₹4,000, preferably Nike or Adidas, a formal shirt for office and a birthday gift under ₹2,000.',
      categories: ['footwear.running-shoes', 'apparel.formal-shirts', 'gifts.birthday'],
      startLandmarkId: 'LM-LGF-P-B12',
      stopIds: [nike, shirts, gifts],
      storeIds: [nike, storeId('Adidas Store', 'FF'), shirts, gifts],
      preference: 'escalator',
      expect: 'Three items extracted; Nike and Adidas listed first for running shoes under ₹4,000; a route from LGF pillar B12 across LGF, FF and SF.',
    },
    {
      id: 'SC-PILLAR-01',
      kind: 'pillar-start',
      title: 'Start near a pillar',
      description: 'A pillar-based start on the lower ground floor.',
      input: "I'm in the basement near pillar B12",
      startLandmarkId: 'LM-LGF-P-B12',
      expect: 'Resolves to LM-LGF-P-B12 on LGF without an AI call, then asks the shopper to confirm.',
    },
    {
      id: 'SC-AMBIG-01',
      kind: 'ambiguous-start',
      title: 'Start near a lift',
      description: 'Two lifts match; the app must ask which one.',
      input: 'I am near the lift',
      landmarkIds: ['LM-UGF-LIFT-01', 'LM-UGF-LIFT-02'],
      expect: 'Presents the west and east lifts as candidates and asks the shopper to choose.',
    },
    {
      id: 'SC-ROUTE-01',
      kind: 'multi-floor-route',
      title: 'Lower ground to first and second floor',
      description: 'A route from the LGF pillar start to a store on FF and a store on SF.',
      startLandmarkId: 'LM-LGF-P-B12',
      stopIds: [nike, gifts],
      preference: 'lift',
      expect: 'A connected route with at least two floor changes, each through a valid connector.',
    },
    {
      id: 'SC-FACIL-01',
      kind: 'facility-stop',
      title: 'Add a cafe stop',
      description: 'Insert a refreshments stop between two stores where it adds the least walking.',
      startLandmarkId: 'LM-LGF-P-B12',
      stopIds: [nike, gifts],
      facilityType: 'refreshments',
      expect: 'The cafe or kiosk with the smallest added cost is inserted; a washroom stop works the same way.',
    },
    {
      id: 'SC-UNSUP-01',
      kind: 'unsupported-request',
      title: 'Item with no catalogue match',
      description: 'A request that is outside the taxonomy.',
      input: 'I want a unicorn saddle',
      expect: 'Category unsupported; the app says no matching demonstration catalogue entry was found.',
    },
    {
      id: 'SC-DUPE-01',
      kind: 'duplicate-store-name',
      title: 'Same store name on two floors',
      description: 'Hollow Brew Cafe exists on LGF and UGF, and a similar Hollow Brew Express kiosk exists on SF.',
      input: "I'm outside Hollow Brew Cafe",
      storeIds: [storeId('Hollow Brew Cafe', 'LGF'), storeId('Hollow Brew Cafe', 'UGF'), storeId('Hollow Brew Express', 'SF')],
      expect: 'Asks which floor before using a store entrance as the start.',
    },
    {
      id: 'SC-DISC-01',
      kind: 'disconnected-graph',
      title: 'Disconnected graph',
      description: 'A deliberately broken graph used to test error handling. It is excluded from validate:data.',
      fixture: 'data/fixtures/invalid/routing-disconnected.graph.json',
      expect: 'The route planner reports the unreachable stops and does not start navigation.',
    },
  ],
});

// Proposal document.
const allUnits = stores;
const byFloor = (floor) => allUnits.filter((s) => s.floor === floor);
const money = (n) => `₹${new Intl.NumberFormat('en-IN').format(n)}`;
const lines = [];
lines.push('# S1 roster and catalogue proposal');
lines.push('');
lines.push('> **Status: PROPOSED. Awaiting owner approval.** Generated by `scripts/author-data/index.mjs` in sprint S1 (roadmap I-03). Nothing here is approved until the owner says so. All data is prototype data. Prices are demo prices. Store names are fictional unless noted; real brand names are plain text, no logos.');
lines.push('');
lines.push('## How to approve');
lines.push('');
lines.push('Reply with approval, or list changes (rename, move, add, remove a store or product). After approval, `docs/roadmap.md` I-03 can be ticked once `npm run validate:data` passes and the roster status fields in `stores.json` and `products.json` change from `awaiting-owner-approval` to `approved`.');
lines.push('');
lines.push('## Summary');
lines.push('');
const kioskCount = stores.filter((s) => s.kind === 'kiosk').length;
lines.push(`- ${stores.length} stores and kiosks (${stores.length - kioskCount} stores, ${kioskCount} kiosks). Target: 60 to 70.`);
lines.push(`- ${products.length} products in ${TAXONOMY.length} categories. Target: 150 to 250.`);
lines.push('- Provenance: `layout-reference` means the slot is inspired by the reference floor plans, `created-demo` means created for this project, `assumed` needs approval (none used).');
lines.push('- Duplicate and similar names for clarification tests: Hollow Brew Cafe (LGF and UGF), Hollow Brew Express (SF kiosk), Giftwala (LGF) and Gift Garden (SF).');
lines.push('- Demo coverage: Nike, Adidas and three more footwear brands on FF; formal shirts from six brands in three materials; birthday gifts on every floor; cafes, kiosks and washrooms for facility stops; pillar B12 on LGF.');
lines.push('');
lines.push('## Stores and kiosks by floor');
for (const [floor, name] of FLOORS) {
  lines.push('');
  lines.push(`### ${floor}: ${name}`);
  lines.push('');
  lines.push('| ID | Name | Group | Space | Provenance |');
  lines.push('|---|---|---|---|---|');
  for (const s of byFloor(floor)) {
    lines.push(`| ${s.id} | ${s.name} | ${s.categoryGroup} | ${layouts[floor].spaces[s.id]} | ${s.provenance} |`);
  }
}
lines.push('');
lines.push('Spaces name bays on the floor plan: `N` is the north strip, `S` the south strip, `I1` to `I8` are the inner blocks, `K*` are atrium kiosk spots, `+` joins bays and `:1/2` is half a bay. Rectangles are in `data/mall/hollow-moon/layout/{floor}.json`.');
lines.push('');
lines.push('## Taxonomy');
lines.push('');
lines.push('| Category | Subcategories | Attributes |');
lines.push('|---|---|---|');
for (const c of TAXONOMY) {
  lines.push(`| \`${c.id}\` | ${c.subcategories.join(', ') || 'none'} | ${Object.entries(c.attributes).map(([k, v]) => `${k}: ${v.join('/')}`).join('; ')} |`);
}
lines.push('');
lines.push('## Catalogue by category');
const storeName = new Map(stores.map((s) => [s.id, s.name]));
for (const c of TAXONOMY) {
  const list = products.filter((p) => p.category === c.id);
  lines.push('');
  lines.push(`### ${c.id} (${list.length})`);
  lines.push('');
  lines.push('| ID | Name | Store | Floor | Demo price |');
  lines.push('|---|---|---|---|---|');
  for (const p of list) lines.push(`| ${p.id} | ${p.name} | ${storeName.get(p.storeId)} (${p.storeId}) | ${p.floor} | ${money(p.priceInr)} |`);
}
lines.push('');
lines.push('## Assumptions and limits');
lines.push('');
lines.push('- Footprints and graph topology are schematic and generated from the layout files; they are not a copy of any real floor plan.');
lines.push('- Pillar numbers are demo data created for this project. A pillar exists only where a grid point is walkable and not inside a store, void, garden, fire core or connector.');
lines.push('- Product records do not store an entrance node. The entrance is derived from the store: `graph.json` has one place per store and kiosk with the entrance node (node IDs are generated and may change when a layout changes).');
lines.push('- Real brand names (Nike, Adidas, Puma, Skechers, Bata, Metro, Van Heusen, Louis Philippe, Allen Solly, Peter England, Arrow, Jockey) appear as plain text for the demo scenario. Model names are generic demo names and make no claim about real products.');
lines.push('- Vacant bays are left empty on purpose; the owner may ask for more stores.');
lines.push('');
writeText(join(REPO_ROOT, 'docs', 'data', 's1-roster-proposal.md'), `${lines.join('\n')}\n`);

console.log(`author-data: ${stores.length} stores and kiosks, ${products.length} products, ${Object.values(layouts).reduce((n, l) => n + l.layout.pillars.length, 0)} pillars.`);
