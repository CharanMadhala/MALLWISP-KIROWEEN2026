import type { ReactElement } from 'react';
import type { RouteObject } from 'react-router';

import { AssistantScreen } from '../features/assistant/AssistantScreen';
import { DoneScreen } from '../features/completion/DoneScreen';
import { DiscoverScreen } from '../features/discover/DiscoverScreen';
import { NavigationScreen } from '../features/navigation/NavigationScreen';
import { LocationScreen } from '../features/location/LocationScreen';
import { PlanningScreen } from '../features/planning/PlanningScreen';
import { RouteSummaryScreen } from '../features/route-summary/RouteSummaryScreen';
import { ListScreen } from '../features/list-review/ListScreen';
import { StoreScreen } from '../features/store/StoreScreen';
import { WelcomeScreen } from '../features/welcome/WelcomeScreen';
import { createGuard } from './guards';
import { NotFound } from './placeholders/NotFound';
import { RouteError } from './placeholders/RouteError';
import { RoutePlaceholder } from './placeholders/RoutePlaceholder';
import { RootLayout } from './RootLayout';
import { ROUTE_TABLE } from './route-table';
import type { SessionStore } from './session-store';

/** Screens that are built. A route without one still shows a placeholder. */
const SCREENS: Readonly<Record<string, () => ReactElement>> = {
  '/': () => <WelcomeScreen />,
  '/assistant': () => <AssistantScreen />,
  '/list': () => <ListScreen />,
  '/discover': () => <DiscoverScreen />,
  '/start': () => <LocationScreen />,
  '/planning': () => <PlanningScreen />,
  '/route': () => <RouteSummaryScreen />,
  '/navigate': () => <NavigationScreen />,
  '/store/:storeId': () => <StoreScreen />,
  '/done': () => <DoneScreen />,
};

/** The route objects: one RootLayout, one guarded route per Route_Table entry, and a not-found catch-all. */
export function createRoutes(store: SessionStore): RouteObject[] {
  return [
    {
      element: <RootLayout />,
      children: [
        {
          errorElement: <RouteError />,
          children: [
            ...ROUTE_TABLE.map(
              (entry): RouteObject => ({
                path: entry.path,
                loader: createGuard(store, entry.step),
                element: SCREENS[entry.path]?.() ?? <RoutePlaceholder path={entry.path} />,
              }),
            ),
            { path: '*', element: <NotFound /> },
          ],
        },
      ],
    },
  ];
}
