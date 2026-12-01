export const JOURNEY_STEPS = [
  'welcome',
  'assistant',
  'list',
  'discover',
  'start',
  'planning',
  'route',
  'navigate',
  'done',
] as const;

export type JourneyStepId = (typeof JOURNEY_STEPS)[number];

/** The completed steps, kept in journey order. */
export type CompletedSteps = readonly JourneyStepId[];

function indexOfStep(step: JourneyStepId): number {
  return JOURNEY_STEPS.indexOf(step);
}

/** A step is allowed only when every earlier step is complete. */
export function isStepAllowed(completed: CompletedSteps, step: JourneyStepId): boolean {
  return JOURNEY_STEPS.slice(0, indexOfStep(step)).every((earlier) => completed.includes(earlier));
}

/** The first step not yet complete, or `done` when everything is complete. */
export function earliestIncompleteStep(completed: CompletedSteps): JourneyStepId {
  return JOURNEY_STEPS.find((step) => !completed.includes(step)) ?? 'done';
}

/** Adds an allowed step to the set. Earlier and later completed steps are kept. A step that is not allowed leaves the set unchanged. */
export function completeStep(completed: CompletedSteps, step: JourneyStepId): CompletedSteps {
  if (!isStepAllowed(completed, step)) return completed;
  return JOURNEY_STEPS.filter((candidate) => candidate === step || completed.includes(candidate));
}

/** Removes `step` and every later step. The result is always a valid set. */
export function truncateFrom(completed: CompletedSteps, step: JourneyStepId): CompletedSteps {
  const cut = indexOfStep(step);
  return JOURNEY_STEPS.filter((candidate, index) => index < cut && completed.includes(candidate));
}

/** True when the set has known ids only, no duplicates, and every member's predecessors are members. */
export function isValidCompletedSet(completed: readonly string[]): boolean {
  const known = new Set<string>(JOURNEY_STEPS);
  if (new Set(completed).size !== completed.length) return false;
  if (!completed.every((step) => known.has(step))) return false;
  return JOURNEY_STEPS.every((step, index) => {
    if (!completed.includes(step)) return true;
    return JOURNEY_STEPS.slice(0, index).every((earlier) => completed.includes(earlier));
  });
}

export function resetJourney(): CompletedSteps {
  return [];
}
