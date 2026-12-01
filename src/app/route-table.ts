import type { CompletedSteps, JourneyStepId } from './journey';

export type HeaderStep = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type HeaderVariant = 'light' | 'night';

export interface RouteEntry {
  /** React Router path pattern. */
  path: string;
  step: JourneyStepId;
  headerStep: HeaderStep;
  variant: HeaderVariant;
  /** Screen name. Used for the h1 and as `<name> - MallWisp` in the document title. */
  title: string;
}

/** The single source of routes, guards, header step, header variant and page titles. Variants follow screen-inventory.md. */
export const ROUTE_TABLE: readonly RouteEntry[] = [
  { path: '/', step: 'welcome', headerStep: 0, variant: 'light', title: 'Welcome' },
  { path: '/assistant', step: 'assistant', headerStep: 1, variant: 'night', title: 'Shopping assistant' },
  { path: '/list', step: 'list', headerStep: 2, variant: 'night', title: 'Your list' },
  { path: '/discover', step: 'discover', headerStep: 3, variant: 'night', title: 'Discover products' },
  { path: '/start', step: 'start', headerStep: 4, variant: 'night', title: 'Starting location' },
  { path: '/planning', step: 'planning', headerStep: 5, variant: 'light', title: 'Planning your route' },
  { path: '/route', step: 'route', headerStep: 5, variant: 'night', title: 'Route summary' },
  { path: '/navigate', step: 'navigate', headerStep: 6, variant: 'light', title: 'Navigation' },
  { path: '/store/:storeId', step: 'navigate', headerStep: 6, variant: 'night', title: 'Store arrival' },
  { path: '/done', step: 'done', headerStep: 7, variant: 'light', title: 'All done' },
];

export const NOT_FOUND_TITLE = 'Page not found';

/** A store id is 1 to 64 letters, digits, hyphens or underscores. */
const STORE_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export function isValidStoreId(value: string): boolean {
  return STORE_ID_PATTERN.test(value);
}

/** The concrete URL a step opens. `navigate` opens `/navigate`, not the store route. */
export function routeForStep(step: JourneyStepId): string {
  const entry = ROUTE_TABLE.find((candidate) => candidate.step === step && !candidate.path.includes(':'));
  if (entry === undefined) throw new Error(`No route for step "${step}".`);
  return entry.path;
}

/** The entry for a pathname, or undefined for an unknown URL or an invalid store id. */
export function findRouteEntry(pathname: string): RouteEntry | undefined {
  const normalised = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  const exact = ROUTE_TABLE.find((entry) => entry.path === normalised);
  if (exact !== undefined) return exact;
  const storeMatch = /^\/store\/([^/]+)$/.exec(normalised);
  if (storeMatch !== null && isValidStoreId(storeMatch[1] ?? '')) {
    return ROUTE_TABLE.find((entry) => entry.path === '/store/:storeId');
  }
  return undefined;
}

/** True for `/navigate` and `/store/...`, the group where leaving asks to pause. */
export function isNavigationGroup(pathname: string): boolean {
  return pathname === '/navigate' || pathname === '/navigate/' || pathname.startsWith('/store/');
}

/** The journey step a header number points to (the last step shown at that number). */
const HEADER_NUMBER_TO_STEP: Readonly<Record<1 | 2 | 3 | 4 | 5 | 6 | 7, JourneyStepId>> = {
  1: 'assistant',
  2: 'list',
  3: 'discover',
  4: 'start',
  5: 'route',
  6: 'navigate',
  7: 'done',
};

/** The URL for a header step number, only when that step is complete. */
export function stepHref(completed: CompletedSteps, headerNumber: 1 | 2 | 3 | 4 | 5 | 6 | 7): string | undefined {
  const step = HEADER_NUMBER_TO_STEP[headerNumber];
  return completed.includes(step) ? routeForStep(step) : undefined;
}
