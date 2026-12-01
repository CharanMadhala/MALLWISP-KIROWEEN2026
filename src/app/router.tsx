import { createBrowserRouter } from 'react-router';

import { createRoutes } from './routes';
import { sessionStore } from './session-store';

type AppRouter = ReturnType<typeof createBrowserRouter>;

let router: AppRouter | undefined;

/** One browser router for the page. Created on first use, after the session has been restored. */
export function getRouter(): AppRouter {
  router ??= createBrowserRouter(createRoutes(sessionStore));
  return router;
}
