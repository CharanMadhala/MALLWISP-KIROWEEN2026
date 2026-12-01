import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import {
  completeStep,
  earliestIncompleteStep,
  isStepAllowed,
  isValidCompletedSet,
  JOURNEY_STEPS,
  resetJourney,
  truncateFrom,
} from './journey';
import type { CompletedSteps, JourneyStepId } from './journey';

const stepArb = fc.constantFrom<JourneyStepId>(...JOURNEY_STEPS);

function applyAll(steps: readonly JourneyStepId[]): CompletedSteps {
  return steps.reduce<CompletedSteps>((completed, step) => completeStep(completed, step), resetJourney());
}

describe('Journey_Machine examples', () => {
  it('lists the nine steps in order', () => {
    expect(JOURNEY_STEPS).toEqual([
      'welcome',
      'assistant',
      'list',
      'discover',
      'start',
      'planning',
      'route',
      'navigate',
      'done',
    ]);
  });

  it('allows welcome on an empty journey and nothing else', () => {
    expect(isStepAllowed([], 'welcome')).toBe(true);
    expect(isStepAllowed([], 'assistant')).toBe(false);
    expect(isStepAllowed([], 'done')).toBe(false);
  });

  it('allows done only when navigate is complete', () => {
    const upToRoute = JOURNEY_STEPS.slice(0, 7);
    expect(isStepAllowed(upToRoute, 'done')).toBe(false);
    expect(isStepAllowed(JOURNEY_STEPS.slice(0, 8), 'done')).toBe(true);
  });

  it('finds the earliest incomplete step', () => {
    expect(earliestIncompleteStep([])).toBe('welcome');
    expect(earliestIncompleteStep(['welcome', 'assistant'])).toBe('list');
    expect(earliestIncompleteStep(JOURNEY_STEPS)).toBe('done');
  });

  it('completes an allowed step and ignores a step that is not allowed', () => {
    expect(completeStep([], 'welcome')).toEqual(['welcome']);
    expect(completeStep([], 'list')).toEqual([]);
  });

  it('keeps later steps complete when an earlier step is completed again', () => {
    const full = JOURNEY_STEPS.slice(0, 5);
    expect(completeStep(full, 'assistant')).toEqual(full);
  });

  it('keeps the set in journey order and without duplicates', () => {
    expect(completeStep(['welcome'], 'assistant')).toEqual(['welcome', 'assistant']);
    expect(completeStep(['welcome'], 'welcome')).toEqual(['welcome']);
  });

  it('resets to an empty set', () => {
    expect(resetJourney()).toEqual([]);
  });

  it('rejects duplicates, unknown ids and gaps in a stored set', () => {
    expect(isValidCompletedSet(['welcome', 'welcome'])).toBe(false);
    expect(isValidCompletedSet(['welcome', 'nope'])).toBe(false);
    expect(isValidCompletedSet(['assistant'])).toBe(false);
    expect(isValidCompletedSet(['welcome', 'list'])).toBe(false);
    expect(isValidCompletedSet([])).toBe(true);
    expect(isValidCompletedSet(['welcome', 'assistant'])).toBe(true);
  });
});

describe('Journey_Machine properties', () => {
  it('P1: any sequence of completeStep calls leaves a valid completed set', () => {
    fc.assert(
      fc.property(fc.array(stepArb, { maxLength: 40 }), (steps) => {
        expect(isValidCompletedSet(applyAll(steps))).toBe(true);
      }),
    );
  });

  it('P2: the earliest incomplete step is always allowed', () => {
    fc.assert(
      fc.property(fc.array(stepArb, { maxLength: 40 }), (steps) => {
        const completed = applyAll(steps);
        expect(isStepAllowed(completed, earliestIncompleteStep(completed))).toBe(true);
      }),
    );
  });

  it('P3: a step allowed for a set is allowed for any valid superset', () => {
    fc.assert(
      fc.property(fc.array(stepArb, { maxLength: 40 }), fc.array(stepArb, { maxLength: 40 }), stepArb, (a, b, step) => {
        const small = applyAll(a);
        const large = applyAll([...a, ...b]);
        if (isStepAllowed(small, step)) expect(isStepAllowed(large, step)).toBe(true);
      }),
    );
  });
});

describe('truncateFrom', () => {
  it('removes the step and every later step', () => {
    const all = applyAll([...JOURNEY_STEPS]);
    expect(truncateFrom(all, 'list')).toEqual(['welcome', 'assistant']);
    expect(truncateFrom(all, 'welcome')).toEqual([]);
  });

  it('leaves a shorter set unchanged', () => {
    expect(truncateFrom(['welcome', 'assistant'], 'list')).toEqual(['welcome', 'assistant']);
  });

  it('always returns a valid set', () => {
    fc.assert(
      fc.property(fc.array(stepArb), stepArb, (steps, cut) => {
        expect(isValidCompletedSet(truncateFrom(applyAll(steps), cut))).toBe(true);
      }),
    );
  });
});
