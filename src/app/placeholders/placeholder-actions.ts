import { JOURNEY_STEPS } from '../journey';
import type { JourneyStepId } from '../journey';
import { routeForStep } from '../route-table';
import type { SessionState } from '../session-store';

export const PLACEHOLDER_STORE_ID = 'placeholder-store';

export interface PlaceholderAction {
  label: string;
  /** Updates the session and returns the URL to open. */
  perform: (session: SessionState) => string;
}

function completeAndOpenNext(step: JourneyStepId): PlaceholderAction['perform'] {
  return (session) => {
    session.completeStep(step);
    const next = JOURNEY_STEPS[JOURNEY_STEPS.indexOf(step) + 1];
    return routeForStep(next ?? 'done');
  };
}

/** What each remaining placeholder's one action does, keyed by route path. Entries go as feature sprints land (Screens 1 to 4 are built). */
export const PLACEHOLDER_ACTIONS: Readonly<Record<string, PlaceholderAction>> = {
  '/start': { label: 'Continue', perform: completeAndOpenNext('start') },
  '/planning': { label: 'Continue', perform: completeAndOpenNext('planning') },
  '/route': { label: 'Continue', perform: completeAndOpenNext('route') },
  '/navigate': {
    label: 'Continue',
    perform: (session) => {
      session.setSelectedStoreId(PLACEHOLDER_STORE_ID);
      return `/store/${PLACEHOLDER_STORE_ID}`;
    },
  },
  '/store/:storeId': { label: 'Continue', perform: completeAndOpenNext('navigate') },
  '/done': {
    label: 'Start a new list',
    perform: (session) => {
      session.reset();
      return '/';
    },
  },
};
