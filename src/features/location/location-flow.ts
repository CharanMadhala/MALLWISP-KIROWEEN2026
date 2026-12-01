import { resolveLocation, validateAiChoice } from '../../domain/location';
import type { LocationIndex } from '../../domain/location';
import type { LocationAction } from './location-state';
import { failureMessage } from './location-service';
import type { LocationService } from './location-service';

const UNUSABLE = 'The assistant gave an answer I could not check against the mall data. Choose your place from the list or tap the map instead.';

/**
 * The one decision step for a typed description. Deterministic first. The AI is asked only when the pipeline has
 * a probable shortlist but no confident answer, once per call, and its answer is kept only if every id is in the
 * shortlist. Never throws; every failure becomes an `ai-failed` action that keeps the shopper's text.
 */
export async function resolveText(
  text: string,
  index: LocationIndex,
  service: LocationService,
  attemptKey: string,
  onAiStart: () => void,
): Promise<LocationAction> {
  const resolution = resolveLocation(text, index);
  if (!(resolution.confidence === 'probable' && resolution.needsAi && resolution.candidates.length > 0)) {
    return { type: 'resolved', resolution };
  }
  onAiStart();
  const outcome = await service.interpret(text, resolution.candidates, attemptKey);
  if (!outcome.ok) return { type: 'ai-failed', message: failureMessage(outcome.reason), candidates: resolution.candidates };
  const checked = validateAiChoice(outcome.result, resolution.candidates);
  if (checked.confidence === 'none' && outcome.result.candidates.some((c) => c.confidence !== 'none')) {
    return { type: 'ai-failed', message: UNUSABLE, candidates: resolution.candidates };
  }
  return { type: 'resolved', resolution: checked };
}
