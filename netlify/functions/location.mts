import { createAiDeps } from '../../src/server/ai/runtime';
import { createLocationHandler } from '../../src/server/handlers/location';

// Thin wrapper: no logic.
const handler = createLocationHandler(createAiDeps(process.env));

export default (request: Request): Promise<Response> => handler(request);
