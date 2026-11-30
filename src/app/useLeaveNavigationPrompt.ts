import { useBlocker } from 'react-router';

import { hasSkipPause } from './navigation-state';
import { isNavigationGroup } from './route-table';

/**
 * Blocks a move from the navigation group (/navigate, /store/...) to any other route, except forward moves
 * and Start over that carry the skip flag. Moving inside the group never asks.
 */
export function useLeaveNavigationPrompt() {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isNavigationGroup(currentLocation.pathname) &&
      !isNavigationGroup(nextLocation.pathname) &&
      !hasSkipPause(nextLocation.state),
  );
  return {
    open: blocker.state === 'blocked',
    /** Continue the blocked navigation. */
    proceed: () => {
      if (blocker.state === 'blocked') blocker.proceed();
    },
    /** Cancel the blocked navigation. */
    stay: () => {
      if (blocker.state === 'blocked') blocker.reset();
    },
  };
}
