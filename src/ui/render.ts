import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

/**
 * Renders to static markup for unit tests. Vitest scopes CSS Module class names as `_name_hash`;
 * this turns them back into `name` so tests can assert on class hooks.
 */
export function render(element: ReactElement): string {
  return renderToStaticMarkup(element).replace(/\b_([A-Za-z0-9]+)_[0-9a-f]{6}\b/g, '$1');
}
