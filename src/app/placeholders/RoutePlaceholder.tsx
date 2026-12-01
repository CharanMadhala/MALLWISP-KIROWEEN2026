import { useNavigate } from 'react-router';

import { navigateWithoutPause } from '../navigation-state';
import { ROUTE_TABLE } from '../route-table';
import { sessionStore } from '../session-store';
import { PLACEHOLDER_ACTIONS } from './placeholder-actions';
import { ScreenPlaceholder } from './ScreenPlaceholder';

/** The placeholder for one route of the Route_Table. */
export function RoutePlaceholder({ path }: { path: string }) {
  const navigate = useNavigate();
  const entry = ROUTE_TABLE.find((candidate) => candidate.path === path);
  const action = PLACEHOLDER_ACTIONS[path];
  if (entry === undefined || action === undefined) {
    throw new Error(`No placeholder for route "${path}".`);
  }
  return (
    <ScreenPlaceholder
      title={entry.title}
      continueLabel={action.label}
      onContinue={() => {
        const destination = action.perform(sessionStore.getState());
        // Moving forward on purpose never asks to pause.
        navigateWithoutPause(() => void navigate(destination));
      }}
    />
  );
}
