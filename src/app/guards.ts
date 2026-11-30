import { redirect } from 'react-router';
import type { LoaderFunctionArgs } from 'react-router';

import { earliestIncompleteStep, isStepAllowed } from './journey';
import type { JourneyStepId } from './journey';
import { isValidStoreId, routeForStep } from './route-table';
import type { SessionStore } from './session-store';

/** Builds a route loader that redirects (replace) to the earliest incomplete step when `step` is not allowed. */
export function createGuard(store: SessionStore, step: JourneyStepId) {
  return function guardLoader({ params }: Pick<LoaderFunctionArgs, 'params'>): Response | null {
    const completed = store.getState().completedSteps;
    if (!isStepAllowed(completed, step)) {
      return redirect(routeForStep(earliestIncompleteStep(completed)));
    }
    if (params.storeId !== undefined && !isValidStoreId(params.storeId)) {
      // React Router treats a thrown Response as a route error response (404 here).
      // eslint-disable-next-line @typescript-eslint/only-throw-error
      throw new Response('Not found', { status: 404 });
    }
    return null;
  };
}
