# 0012 - S0c router, journey state, persistence, dialog and placeholder choices

- **Date:** 3 December 2026
- **Status:** Accepted (owner)
- **Approved by:** the owner, with the S0c requirements, design and tasks and the sprint plan `docs/plans/2026-12-03-sprint-plan-i04-i05-i06.md`, including the new dependencies `react-router`, `zustand` and `zod`.

## Context and problem

The S0c requirements (roadmap I-02c) need one URL per screen, guards that keep the shopper on a valid step, a small journey state machine, a session that survives refresh without being trusted, and a confirmed Start over. The design left open how the router is created, how the store is shaped and persisted, how the dialog is built, how the header links navigate and what the placeholder screens contain.

## Options considered

1. **Router mode.** (a) Declarative `BrowserRouter` with guard components. (b) Data router (`createBrowserRouter`) with loaders.
2. **Persistence.** (a) Zustand `persist` middleware. (b) A small own layer on a vanilla Zustand store, with the saved text parsed by a Zod schema.
3. **Session contents.** (a) Progress, selected store id and paused flag only. (b) Also the list and route data now.
4. **Dialog.** (a) A focus-trap library. (b) The native `<dialog>` with `showModal()`.
5. **Header links.** (a) Change the Header to use router links. (b) Keep the Header presentational and let the layout open same-origin header anchors through the router.
6. **Placeholders.** (a) Real screen shells now. (b) Thin, visibly labelled placeholders in `src/app/placeholders/`.

## Decision

- Router: option 1(b). `react-router` 8.5.3 (MIT). Loaders redirect before a guarded screen renders, and `useBlocker` gives the pause prompt. `RouterProvider` comes from `react-router/dom`. The router is created on first use (`getRouter()`), so importing `App` in the Node test environment does not need a browser.
- Persistence: option 2(b). `zustand` 5.1.0 (MIT) as a vanilla store, own `loadSession`, `saveSession` and `clearSession` in `src/app/session-persistence.ts`, key `mallwisp.session`, `schemaVersion: 1`. `zod` 4.6.7 (MIT) validates the stored text with a strict schema. Invalid, old or out-of-order data is removed and a dismissible warning Notice is shown. A missing or throwing `localStorage` falls back to an in-memory storage.
- Zod runs with `z.config({ jitless: true })`. Zod 4 otherwise tests `new Function`, which the CSP (`script-src 'self'`, no `unsafe-eval`) reports as a violation even when it is caught. The CSP e2e test found this.
- Session contents: option 3(a). List, selection and route slices arrive with their own sprints and schema changes.
- Dialog: option 4(b). `src/ui/ConfirmDialog/` on the native dialog. Esc and backdrop click call `onCancel`. Focus starts on Cancel, Tab and Shift+Tab wrap inside the dialog, and focus returns to the opener on close. The scrim is the `ink` token at 55% (`color-mix`), the same value as the `mwConfirm` preview.
- Header links: option 5(b). `RootLayout` listens for plain left clicks on `header a[href]` and calls `navigate`. This closes S0b deviation D3 without changing the Header.
- Pause prompt: leaving `/navigate` or `/store/:storeId` for any other route asks "Pause your journey?". Forward moves made by the placeholders and Start over bypass it through `navigateWithoutPause`, a flag that exists only during the `navigate` call. Location state was tried first and rejected: Back replays the state saved in the history entry, so it would have skipped the prompt on Back.
- Placeholders: option 6(b). One `ScreenPlaceholder` and one action table. The welcome screen title is "Welcome" (the former "MallWisp" h1 text moved to the brand link and document title).

## Reasoning and trade-offs

- Loaders keep a guarded screen from rendering for even one frame, which a component effect cannot do.
- The `persist` middleware merges and migrates silently. Here a bad restore must be validated, must never throw and must tell the shopper, so a small own layer is clearer and easier to test with a fake storage.
- Native `<dialog>` gives a modal focus scope and inert background with no dependency. Cost: Tab wrap and focus return are written by hand, and behaviour is tested in Playwright, not in the Node unit tests.
- Keeping the Header presentational avoids changing a verified S0b component.
- Bundle cost: the JavaScript bundle grew from 71.71 kB to about 129 kB gzip (`react-router` and `zod`), still below the 200 KB gzip budget.

## Consequences

- Zustand's `useStore` uses the initial state on the server, so a static render in Vitest shows no completed steps. The header link form is therefore covered by `route-table.test.ts` (`stepHref`) and by Playwright, not by a server render.
- The Header hides the progress list at 900px and below (S0b design), so completed step links exist on desktop only. Phones show the compact "Step n of 7" text.
- A later sprint that adds persisted data must bump `SCHEMA_VERSION` and either migrate or accept the discard Notice.
- Each file in `src/app/placeholders/` is replaced by a feature in `src/features/`; `PLACEHOLDER_ACTIONS` shrinks as that happens.
- Updated: `docs/roadmap.md` (I-02c), `docs/kiro-setup-overview.txt`, `docs/setup/getting-started.md`.
