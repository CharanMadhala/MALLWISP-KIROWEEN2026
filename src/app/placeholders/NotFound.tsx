import { Link } from 'react-router';

import { Stack } from '../../ui/layout/Stack';

/** Shown for an unknown URL and for an invalid store id. */
export function NotFound() {
  return (
    <Stack>
      <h1 className="h1" tabIndex={-1}>
        Page not found
      </h1>
      <p className="lede">We could not find that page.</p>
      <p>
        <Link className="tap-link" to="/">Back to the start</Link>
      </p>
    </Stack>
  );
}
