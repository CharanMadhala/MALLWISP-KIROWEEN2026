import categories from '../../data/mall/hollow-moon/categories.json' with { type: 'json' };
import { createAiDeps } from '../../src/server/ai/runtime';
import { loadTaxonomy } from '../../src/server/ai/taxonomy-source';
import { createHealthHandler } from '../../src/server/handlers/health';

// Thin wrapper: no logic. Reports whether the taxonomy loaded.
const handler = createHealthHandler(createAiDeps(process.env, { taxonomy: loadTaxonomy(categories) }));

export default (request: Request): Promise<Response> => handler(request);
