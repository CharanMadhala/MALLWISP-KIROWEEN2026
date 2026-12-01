import { z } from 'zod';

import type { Taxonomy, TaxonomyCategory } from './taxonomy';
import type { StructuredSchema } from './types';

export interface ExtractionItem {
  name: string;
  category: string;
  subcategory?: string;
  brands: string[];
  budgetRupees?: number;
  attributes: Record<string, string | undefined>;
  useCase?: string;
  notes?: string;
  clarifications: string[];
}

export interface ExtractionResult {
  items: ExtractionItem[];
  unsupported: string[];
}

export const CONFIDENCE_LEVELS = ['exact', 'probable', 'ambiguous', 'none'] as const;
export type Confidence = (typeof CONFIDENCE_LEVELS)[number];

export interface LocationCandidate {
  id: string;
  confidence: Confidence;
}

export interface LocationResult {
  candidates: LocationCandidate[];
  question?: string;
}

export const MAX_ITEMS = 20;

function enumOf(values: readonly string[]): z.ZodEnum<Record<string, string>> {
  if (values.length === 0) throw new Error('A schema enum needs at least one value');
  return z.enum(values as [string, ...string[]]);
}

const commonFields = {
  name: z.string().trim().min(1).max(100),
  brands: z.array(z.string().trim().min(1).max(60)).max(10),
  budgetRupees: z.number().positive().finite().optional(),
  useCase: z.string().max(200).optional(),
  notes: z.string().max(500).optional(),
  clarifications: z.array(z.string().min(1).max(300)).max(3),
};

function categoryVariant(category: TaxonomyCategory) {
  const attributeShape: Record<string, z.ZodType> = {};
  for (const [key, values] of Object.entries(category.attributes)) {
    attributeShape[key] = enumOf(values).optional();
  }
  const shape = {
    ...commonFields,
    category: z.literal(category.id),
    attributes: z.strictObject(attributeShape),
    ...(category.subcategories.length > 0 ? { subcategory: enumOf(category.subcategories).optional() } : {}),
  };
  return z.strictObject(shape);
}

const unsupportedVariant = z.strictObject({
  ...commonFields,
  category: z.literal('unsupported'),
  attributes: z.strictObject({}),
});

/**
 * Builds the extraction schema from a taxonomy. Category is a taxonomy ID or `unsupported`;
 * subcategory, attribute keys and attribute values are limited to what that category allows.
 * Unknown values fail validation and are never repaired.
 */
export function buildExtractionSchema(taxonomy: Taxonomy): StructuredSchema<ExtractionResult> {
  const variants = [...taxonomy.categories.map(categoryVariant), unsupportedVariant] as unknown as [
    z.ZodObject,
    ...z.ZodObject[],
  ];
  const item = z.discriminatedUnion('category', variants);
  const zod = z.strictObject({
    items: z.array(item).max(MAX_ITEMS),
    unsupported: z.array(z.string().min(1).max(200)).max(MAX_ITEMS),
  }) as unknown as z.ZodType<ExtractionResult>;
  return { name: 'extraction', zod, json: z.toJSONSchema(zod) };
}

/**
 * Builds the location schema. `id` is limited to the candidate set supplied for this call.
 * An empty set throws: the caller must handle "no candidates" before asking the model.
 */
export function buildLocationSchema(candidateIds: readonly string[]): StructuredSchema<LocationResult> {
  const unique = [...new Set(candidateIds)];
  const zod = z.strictObject({
    candidates: z
      .array(z.strictObject({ id: enumOf(unique), confidence: z.enum(CONFIDENCE_LEVELS) }))
      .max(5),
    question: z.string().min(1).max(300).optional(),
  }) as unknown as z.ZodType<LocationResult>;
  return { name: 'location', zod, json: z.toJSONSchema(zod) };
}
