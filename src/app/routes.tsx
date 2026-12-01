import type { RouteObject } from 'react-router';

import { createGuard } from './guards';
import { NotFound } from './placeholders/NotFound';
import { RouteError } from './placeholders/RouteError';
import { RoutePlaceholder } from './placeholders/RoutePlaceholder';
import { RootLayout } from './RootLayout';
import { ROUTE_TABLE } from './route-table';
import type { SessionStore } from './session-store';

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
                element: <RoutePlaceholder path={entry.path} />,
              }),
            ),
            { path: '*', element: <NotFound /> },
          ],
        },
      ],
    },
  ];
}
