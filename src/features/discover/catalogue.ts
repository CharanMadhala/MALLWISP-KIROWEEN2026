import { z } from 'zod';
import { buildCatalogue } from '../../domain/discovery';
import type { Catalogue } from '../../domain/discovery';

// Same setting as the session schema: a strict CSP forbids the eval that Zod 4 would otherwise use.
z.config({ jitless: true });

const ProductSchema = z.object({
  id: z.string().regex(/^PR-[A-Z0-9]+-\d{4}$/),
  name: z.string().min(1),
  brand: z.string().min(1),
  model: z.string().optional(),
  category: z.string().min(1),
  subcategory: z.string().optional(),
  attributes: z.record(z.string(), z.string()),
  priceInr: z.number().int().positive(),
  storeId: z.string().min(1),
  floor: z.string().min(1),
  illustration: z.string(),
  keywords: z.array(z.string()),
});
const ProductsFileSchema = z.object({ products: z.array(ProductSchema).min(1) });
const StoresFileSchema = z.object({
  stores: z
    .array(z.object({ id: z.string().min(1), name: z.string().min(1), floor: z.string().min(1), restaurant: z.literal(true).optional() }))
    .min(1),
});
const FloorsFileSchema = z.object({
  floors: z.array(z.object({ id: z.string().min(1), name: z.string().min(1), order: z.number().int() })).min(1),
});

/** Read from the bundled dataset on demand, so the 120 KB catalogue is a separate chunk. */
const FILES = import.meta.glob<unknown>('/data/mall/hollow-moon/{products,stores,floors}.json', { import: 'default' });

export type CatalogueRead = () => Promise<{ products: unknown; stores: unknown; floors?: unknown }>;

/** Reads and validates the files. Anything malformed rejects, so the screen shows its error state. Floors are optional. */
export async function readCatalogue(read: CatalogueRead): Promise<Catalogue> {
  const raw = await read();
  const products = ProductsFileSchema.parse(raw.products);
  const stores = StoresFileSchema.parse(raw.stores);
  const floors = raw.floors === undefined ? undefined : FloorsFileSchema.parse(raw.floors).floors;
  return buildCatalogue(
    products.products,
    stores.stores.map((store) => ({ id: store.id, name: store.name, floor: store.floor, ...(store.restaurant === true ? { restaurant: true } : {}) })),
    floors,
  );
}

async function readBundled(): Promise<{ products: unknown; stores: unknown; floors?: unknown }> {
  const products = FILES['/data/mall/hollow-moon/products.json'];
  const stores = FILES['/data/mall/hollow-moon/stores.json'];
  const floors = FILES['/data/mall/hollow-moon/floors.json'];
  if (products === undefined || stores === undefined) throw new Error('The demo catalogue files are missing.');
  return { products: await products(), stores: await stores(), ...(floors === undefined ? {} : { floors: await floors() }) };
}

let cached: Promise<Catalogue> | undefined;

/** Loads the catalogue once. A failure is not cached, so "Try again" can load it again. */
export function loadCatalogue(): Promise<Catalogue> {
  cached ??= readCatalogue(readBundled).catch((error: unknown) => {
    cached = undefined;
    throw error;
  });
  return cached;
}
