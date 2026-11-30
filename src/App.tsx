import { RouterProvider } from 'react-router/dom';

import { getRouter } from './app/router';

export function App() {
  return <RouterProvider router={getRouter()} />;
}
