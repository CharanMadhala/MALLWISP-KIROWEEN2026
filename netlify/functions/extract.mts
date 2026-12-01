import categories from '../../data/mall/hollow-moon/categories.json' with { type: 'json' };
import { createAiDeps } from '../../src/server/ai/runtime';
import { loadTaxonomy } from '../../src/server/ai/taxonomy-source';
import { createExtractHandler } from '../../src/server/handlers/extract';

// Thin wrapper: no logic. An invalid taxonomy leaves it undefined and the endpoint answers `config`.
const handler = createExtractHandler(createAiDeps(process.env, { taxonomy: loadTaxonomy(categories) }));

export default (request: Request): Promise<Response> => handler(request);
