import { isRouteErrorResponse, Link, useRouteError } from 'react-router';

import { Stack } from '../../ui/layout/Stack';
import { NotFound } from './NotFound';

/** Error element for guarded routes: a 404 response shows the not-found page, anything else a plain message. */
export function RouteError() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFound />;
  return (
    <Stack>
      <h1 className="h1" tabIndex={-1}>
        Something went wrong
      </h1>
      <p className="lede">Please go back to the start and try again.</p>
      <p>
        <Link className="tap-link" to="/">Back to the start</Link>
      </p>
    </Stack>
  );
}
