import { z } from 'zod';

const categoryId = z.string().regex(/^[a-z][a-z0-9.-]{0,63}$/);
const attributeKey = z.string().regex(/^[a-z][a-zA-Z0-9_]{0,31}$/);
const attributeValue = z.string().min(1).max(60).regex(/^[^\p{Cc}]+$/u);

const categorySchema = z.strictObject({
  id: categoryId,
  subcategories: z.array(attributeValue).default([]),
  attributes: z.record(attributeKey, z.array(attributeValue).min(1)).default({}),
  aliases: z.array(attributeValue).default([]),
});

/**
 * The part of `categories.json` (roadmap I-03) that the AI layer needs. The real file does not
 * exist yet; tests use fixtures in `data/fixtures/valid/`. Extra fields are ignored so the real
 * taxonomy may carry more.
 */
export const taxonomySchema = z
  .object({
    categories: z.array(categorySchema).min(1),
  })
  .superRefine((value, ctx) => {
    const seen = new Set<string>();
    for (const category of value.categories) {
      if (category.id === 'unsupported' || seen.has(category.id)) {
        ctx.addIssue({ code: 'custom', message: `Category id not allowed or repeated: ${category.id}` });
      }
      seen.add(category.id);
    }
  });

export type Taxonomy = z.infer<typeof taxonomySchema>;
export type TaxonomyCategory = Taxonomy['categories'][number];

export type TaxonomyParse = { ok: true; taxonomy: Taxonomy } | { ok: false; message: string };

export function parseTaxonomy(value: unknown): TaxonomyParse {
  const parsed = taxonomySchema.safeParse(value);
  if (parsed.success) return { ok: true, taxonomy: parsed.data };
  return { ok: false, message: parsed.error.issues.map((i) => i.message).join('; ') };
}
