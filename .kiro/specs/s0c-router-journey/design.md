# Design Document: S0c Router, Journey State Machine, Persistence, Start Over

## Overview

Roadmap: I-02c. Requirements: `requirements.md`. Approved by the owner with the sprint plan (packages `react-router`, `zustand`, `zod`; one PR per sprint; stacked on `feature/s0b-tokens-shell`).

### Design principles

- Pure logic first: the Journey_Machine and Session_Schema are plain TypeScript, tested in the Node environment without a browser (no jsdom is added; S0b rule).
- One Route_Table drives routes, guards, header step, header variant and page titles.
- Stored data is untrusted input and passes Zod before use.
- Placeholders are thin and disposable; later sprints replace each file in `src/app/placeholders/` with a feature in `src/features/`.

## Architecture

```
src/app/
  route-table.ts          Route_Table: path, step id, header step (0..7), variant, title
  journey.ts              Journey_Machine (pure)
  session-schema.ts       Zod Session_Schema, SCHEMA_VERSION = 1
  session-persistence.ts  load/save/clear with an injected Storage-like object
  session-store.ts        Zustand store (vanilla createStore + useStore hook)
  router.tsx              createBrowserRouter config (layout route + guarded routes)
  RootLayout.tsx          AppShell, Header wiring, restore Notice, dialogs, title and focus
  guards.ts               guard loader: allowed? else redirect(earliest route)
  useLeaveNavigationPrompt.ts  useBlocker based pause prompt
  placeholders/           WelcomePlaceholder, ScreenPlaceholder, NotFound
src/ui/ConfirmDialog/     ConfirmDialog.tsx, .module.css, .test.tsx
```

`src/App.tsx` renders `<RouterProvider router={router} />`. `src/main.tsx` is unchanged except that it imports the session restore before render (the store restores at creation, synchronously, so the first render already has validated data).

### Route_Table

Array of `{ path, step: JourneyStepId, headerStep: 0..7, variant: 'light'|'night', title }`:

| path | step | headerStep | variant |
|---|---|---|---|
| `/` | welcome | 0 | light |
| `/assistant` | assistant | 1 | night |
| `/list` | list | 2 | night |
| `/discover` | discover | 3 | night |
| `/start` | start | 4 | night |
| `/planning` | planning | 5 | light |
| `/route` | route | 5 | night |
| `/navigate` | navigate | 6 | light |
| `/store/:storeId` | navigate | 6 | night |
| `/done` | done | 7 | light |

`routeForStep(step)` returns the concrete URL (`navigate` returns `/navigate`). `stepHref(n)` for the Header maps a header number to the route of the last journey step shown at that number, and returns a URL only when that step is complete.

### Journey_Machine (`journey.ts`)

`JOURNEY_STEPS = ['welcome','assistant','list','discover','start','planning','route','navigate','done'] as const`. State is `readonly JourneyStepId[]` (the completed set, kept in order).

- `isStepAllowed(completed, step)`: every step before `step` is in `completed`.
- `earliestIncompleteStep(completed)`: first step not in `completed`; `done` if all are complete.
- `completeStep(completed, step)`: if `isStepAllowed`, returns a new ordered array including `step`; else returns `completed` unchanged.
- `isValidCompletedSet(completed)`: no duplicates, known ids only, and every member's predecessors are members. Used by the schema refinement.
- `resetJourney()`: `[]`.

Properties (fast-check): P1 after any sequence of `completeStep` the set satisfies `isValidCompletedSet`; P2 `isStepAllowed(c, earliestIncompleteStep(c))` always holds; P3 if a step is allowed for `c` it is allowed for any superset that is valid.

### Session schema and persistence

```ts
const SessionSchema = z.strictObject({
  schemaVersion: z.literal(1),
  completedSteps: z.array(z.enum(JOURNEY_STEPS)).refine(isValidCompletedSet),
  selectedStoreId: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/).nullable(),
  paused: z.boolean(),
});
```

`loadSession(storage)` returns `{ status: 'empty' } | { status: 'restored', session } | { status: 'discarded' }`. It never throws: a throwing `getItem`, invalid JSON, or schema failure yields `discarded` (and removes the key, ignoring a throwing `removeItem`). `saveSession` and `clearSession` swallow storage errors. The default storage comes from `globalThis.localStorage` inside a try block, falling back to an in-memory object. The decision of key name is `mallwisp.session`.

Version policy: the only accepted version is 1. A later schema change must bump the version and either add an explicit migration or accept discard. Discard shows the Notice.

### Session_Store (`session-store.ts`)

`createSessionStore(storage)` returns a Zustand vanilla store with state `{ completedSteps, selectedStoreId, paused, restoreNotice: boolean }` and actions `completeStep(step)`, `setSelectedStoreId(id)`, `setPaused(p)`, `dismissRestoreNotice()`, `reset()`. A `subscribe` writes the persisted slice (not `restoreNotice`) after each change. The app uses one module-level store created from the default storage; tests create stores with fake storage. A custom small persistence layer is used instead of Zustand's `persist` middleware because the restore must be validated with Zod, fall back without throwing and report a notice flag; `persist`'s `merge` and `migrate` hooks would hide those cases. This is recorded in decision 0012.

### Router and guards

`createBrowserRouter([{ element: <RootLayout />, errorElement, children }])`. Each child route has a `loader` built by `guard(step)` that reads the module store with `getState()`, and returns `redirect(routeForStep(earliestIncompleteStep(completed)))` when the step is not allowed. A loader is used (not a component effect) so a guarded screen never renders for a frame. `redirect` replaces history for the navigation in flight. The `/store/:storeId` loader additionally validates the param against the id regex and throws a 404 `Response` (rendered by the `errorElement` as the not-found page). `path: '*'` renders the not-found page with no guard.

Back and Forward re-run loaders because React Router revalidates on navigation, so Requirement 4.4 holds. Restore happens at store creation, before the router is created, so the first loader already sees restored data.

### RootLayout

Reads the matched route from `useMatches()` and the Route_Table to choose header `step` and `variant`, sets `document.title` in an effect, and moves focus to the first `h1` after each location change (skipping the first load only if focus is already inside the page, otherwise focusing too; the `h1` gets `tabIndex={-1}`). Renders `Header` with `brandHref="/"`, `stepHref`, `onStartOver`. The Header renders anchors, so RootLayout supplies a click handler on the header region that intercepts same-origin left-clicks on anchors and calls `navigate(href)`. This keeps the Header component unchanged in S0c (it is presentational per S0b) and avoids a full reload (Requirement 8.4). Ctrl, Meta, Shift and non-left clicks are left to the browser.

Renders the restore Notice (existing `Notice` component, warn variant) above the screen when `restoreNotice` is true, with a dismiss button.

### Start over and pause prompts

One `ConfirmDialog` instance per purpose, both in RootLayout. Start over: `open` state local to RootLayout; on confirm call `store.reset()`, `clearSession`, `navigate('/')`. Focus return uses the dialog's own restore: before `showModal()` the component records `document.activeElement` and refocuses it on close if it is still connected.

Pause prompt: `useBlocker(({ currentLocation, nextLocation }) => inNavGroup(current) && !inNavGroup(next))`. When `blocker.state === 'blocked'` the pause dialog opens; Pause calls `setPaused(true)` then `blocker.proceed()`; Stay calls `blocker.reset()`. `inNavGroup` is true for `/navigate` and paths beginning `/store/`. A Start over confirm from inside the navigation group resets the store first, then navigates; the blocker is bypassed by setting a ref flag `skipPause` before `navigate('/')`.

### ConfirmDialog

Native `<dialog>` with `showModal()` in an effect when `open` becomes true and `close()` when false. `onCancel` event (Esc) is intercepted: `preventDefault()` then `onCancel()`. Backdrop click calls `onCancel`. Title is an `h2` with an id, message is a `p` with an id. Buttons use the existing `Button` (primary and ghost). Styles from tokens only: card face on an ink scrim (`::backdrop`), taken from the `mwConfirm` rules in `design/previews/assets/mallwisp.css` and re-expressed with tokens. Default focus goes to the cancel button (the safer action). Native `<dialog>` modal gives a focus trap and inert background. In the Node test environment only markup is tested (`renderToStaticMarkup`); behaviour is covered by Playwright.

### Placeholders

`ScreenPlaceholder({ title, continueLabel, onContinue })` renders `h1` (tabIndex -1), a paragraph "Placeholder screen. The real screen is built in a later sprint.", and a primary Button. A table in `src/app/placeholders/` maps route to title and next action. No new colours.

## Data Models

Session (persisted) as in the schema above. `restoreNotice` is in memory only.

## Error Handling

| Case | Behaviour |
|---|---|
| Stored value invalid, old version or out of order | Remove key, fresh session, warn Notice |
| `localStorage` missing or throws | In-memory session, no message |
| Guarded URL not allowed | Replace-redirect to earliest incomplete route |
| Bad `storeId` or unknown URL | Not-found page with link to `/` |
| Dialog cancelled | No state change |

## Testing Strategy

Unit tests next to files: `journey.test.ts` (examples plus fast-check), `route-table.test.ts`, `session-schema.test.ts`, `session-persistence.test.ts` (fake storage including throwing), `session-store.test.ts` (reset, persisted slice excludes notice flag, writes after change), `guards.test.ts` (loader returns redirect response for blocked, null for allowed, 404 for bad id), `ConfirmDialog.test.tsx`. Existing `App.test.tsx` is updated: App now needs a router, so render the route table through `createStaticHandler` and `StaticRouterProvider` from `react-router`, or test `ScreenPlaceholder` markup directly; the h1 "MallWisp" assertion moves to the welcome placeholder. End-to-end tests in `e2e/journey.spec.ts` as in Requirement 13.2, using `page.evaluate` to set `localStorage` before reload. The existing `e2e/smoke.spec.ts` and shell tests are updated only where the page text changed.

Bundle budget: S0b recorded a budget in `docs/testing/s0b-verification.md`; S0c reports the new size and flags any budget breach rather than silently raising it.

## Requirements Traceability

| Requirement | Design section |
|---|---|
| 1 | Overview, Dependencies in tasks 2 |
| 2 | Route_Table, Router and guards, Placeholders |
| 3 | Journey_Machine |
| 4 | Router and guards |
| 5 | Session schema, Session_Store |
| 6, 7 | Start over, ConfirmDialog |
| 8 | RootLayout |
| 9 | Start over and pause prompts |
| 10 | Placeholders |
| 11 | RootLayout |
| 12, 13 | Testing Strategy |
| 14 | Documentation tasks |

## Decisions recorded (decision 0012)

1. Data router (`createBrowserRouter`) so loaders guard before render and `useBlocker` is available.
2. Own Zod-validated persistence on top of a vanilla Zustand store instead of the `persist` middleware.
3. Session holds only progress, store id and paused flag.
4. Native `<dialog>` for ConfirmDialog; no focus-trap library.
5. Header stays presentational; RootLayout intercepts anchor clicks for client-side navigation.
6. Disposable placeholders with a visible placeholder label.
