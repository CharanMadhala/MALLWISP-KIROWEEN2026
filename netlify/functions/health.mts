import { createAiDeps } from '../../src/server/ai/runtime';
import { createHealthHandler } from '../../src/server/handlers/health';

// Thin wrapper: no logic.
const handler = createHealthHandler(createAiDeps(process.env));

export default (request: Request): Promise<Response> => handler(request);
