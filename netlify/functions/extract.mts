import { createAiDeps } from '../../src/server/ai/runtime';
import { createExtractHandler } from '../../src/server/handlers/extract';

// Thin wrapper: no logic. The taxonomy is wired in when categories.json exists (roadmap I-03),
// until then this endpoint answers `config`.
const handler = createExtractHandler(createAiDeps(process.env));

export default (request: Request): Promise<Response> => handler(request);
