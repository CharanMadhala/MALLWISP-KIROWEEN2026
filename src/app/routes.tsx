import { lazy, Suspense } from 'react';
import type { ReactElement, ReactNode } from 'react';
import type { RouteObject } from 'react-router';

import { AssistantScreen } from '../features/assistant/AssistantScreen';
import { DiscoverScreen } from '../features/discover/DiscoverScreen';
import { LocationScreen } from '../features/location/LocationScreen';
import { PlanningScreen } from '../features/planning/PlanningScreen';
import { RouteSummaryScreen } from '../features/route-summary/RouteSummaryScreen';
import { ListScreen } from '../features/list-review/ListScreen';
import { WelcomeScreen } from '../features/welcome/WelcomeScreen';
import { Loader } from '../ui/Loader/Loader';
import { createGuard } from './guards';
import { NotFound } from './placeholders/NotFound';
import { RouteError } from './placeholders/RouteError';
import { RoutePlaceholder } from './placeholders/RoutePlaceholder';
import { RootLayout } from './RootLayout';
import { ROUTE_TABLE } from './route-table';
import type { SessionStore } from './session-store';

// S12: the in-mall screens load on demand, so they do not weigh on the first screen (initial JS budget 200 KB).
const NavigationScreen = lazy(() => import('../features/navigation/NavigationScreen').then((m) => ({ default: m.NavigationScreen })));
const StoreScreen = lazy(() => import('../features/store/StoreScreen').then((m) => ({ default: m.StoreScreen })));
const DoneScreen = lazy(() => import('../features/completion/DoneScreen').then((m) => ({ default: m.DoneScreen })));

function Later({ children }: { children: ReactNode }) {
  return <Suspense fallback={<Loader label="Loading the screen" />}>{children}</Suspense>;
}

/** Screens that are built. A route without one still shows a placeholder. */
const SCREENS: Readonly<Record<string, () => ReactElement>> = {
  '/': () => <WelcomeScreen />,
  '/assistant': () => <AssistantScreen />,
  '/list': () => <ListScreen />,
  '/discover': () => <DiscoverScreen />,
  '/start': () => <LocationScreen />,
  '/planning': () => <PlanningScreen />,
  '/route': () => <RouteSummaryScreen />,
  '/navigate': () => (
    <Later>
      <NavigationScreen />
    </Later>
  ),
  '/store/:storeId': () => (
    <Later>
      <StoreScreen />
    </Later>
  ),
  '/done': () => (
    <Later>
      <DoneScreen />
    </Later>
  ),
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
