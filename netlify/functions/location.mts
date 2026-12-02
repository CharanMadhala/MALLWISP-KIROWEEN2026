import landmarks from '../../data/mall/hollow-moon/landmarks.json' with { type: 'json' };
import stores from '../../data/mall/hollow-moon/stores.json' with { type: 'json' };
import { createAiDeps } from '../../src/server/ai/runtime';
import { loadKnownIds } from '../../src/server/ai/taxonomy-source';
import { createLocationHandler } from '../../src/server/handlers/location';

// Thin wrapper: no logic. The known ids let the handler reject shortlist ids that are not in the dataset.
const handler = createLocationHandler(createAiDeps(process.env, { knownIds: loadKnownIds(landmarks, stores) }));

export default (request: Request): Promise<Response> => handler(request);
