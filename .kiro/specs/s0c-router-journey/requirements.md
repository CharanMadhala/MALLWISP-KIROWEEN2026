Roadmap: I-02c
Mode: Initial

# Requirements Document

## Introduction

This spec covers sprint S0c, roadmap sub-entry I-02c ("Router, guards, journey state machine, persistence, Start over dialog"), the last of three sub-entries of roadmap task I-02 (decision 0010). I-02a (S0a) and I-02b (S0b) are verified. The owner approved this spec with the sprint plan `docs/plans/2026-12-03-sprint-plan-i04-i05-i06.md` and the packages `react-router`, `zustand` and `zod`.

The `Roadmap:` header lists only I-02c, so the `update-task-checkbox` hook ticks I-02c and nothing else. The parent I-02 is ticked by hand only after I-02a, I-02b and I-02c are all ticked.

### Objective

Give every later screen sprint a working skeleton: one URL per screen, guards that keep the shopper on a valid step, a small journey state machine, a session that survives refresh and is never trusted without validation, and a confirmed Start over.

### User problem

Without routing and state, each screen sprint would invent its own navigation, back-button behaviour and persistence, and a refresh or a pasted deep link could show a screen with no data behind it.

### User flow

1. The shopper opens `/`. The welcome placeholder offers "Start shopping".
2. Each screen placeholder offers one "Continue" action that completes the step and opens the next one (placeholders are replaced by real screens in later sprints).
3. Opening a later URL directly redirects to the earliest incomplete step.
4. Refresh restores the saved step. Invalid or old saved data shows a short message and starts a fresh session.
5. "Start over" in the header asks for confirmation, then clears the session and opens `/`.
6. Back from `/navigate` asks whether to pause the journey.

### UI/UX requirements

Fidelity target: `design/previews/` (decisions 0007 and 0009). The Confirm_Dialog follows `design-system-components.md` (Confirm dialog row) and the `mwConfirm` preview in `design/previews/components.html` (title, short message, primary and ghost buttons, ink scrim, focus kept inside, `Esc` closes). Header variant per route follows `screen-inventory.md` (night on Screens 2, 3, 4, 7, 8 and 11; light on 1, 5, 9 and 12). No new colour, spacing or font value. Screen placeholders use existing `src/ui/` components only.

### Data requirements

No mall data. Persisted session holds only journey progress, the selected store id and the paused flag. List, selections and route slices are added by their own sprints with their own schema changes.

### AI responsibilities

None.

### Dependencies

- I-02b verified (`src/ui/` components, Header with `stepHref` and `onStartOver` props, AppShell, Footer, Notice, Button).
- New packages (owner approved): `react-router`, `zustand`, `zod`. `zod` is also used by S4a, so the version is recorded for both. No `react-router-dom`, no persistence middleware package other than the one inside `zustand`.
- Steering: `engineering-practices.md` section 3, `product.md` section 7.1, `engineering-standards.md`, `design-system-components.md`, `documentation-governance.md`.
- Node 24 is required for all verification. The first verification command is `node --version`.

### Out of scope

Real screen content (I-07 and later), shopping list and selection state, route data, the action sheet, Bix art, the 3D map, AI calls, deploy, Netlify configuration changes, live Netlify redirect delivery (I-16), and `src/features/` code.

## Glossary

- **Journey_Step**: one of `welcome`, `assistant`, `list`, `discover`, `start`, `planning`, `route`, `navigate`, `done`, in that order.
- **Route_Table**: the single list mapping each URL to a Journey_Step, a header step number (0 to 7) and a header variant.
- **Journey_Machine**: pure functions in `src/app/` that decide the allowed transitions and the earliest incomplete step.
- **Session_Store**: the Zustand store holding the persisted session.
- **Session_Schema**: the Zod schema with `schemaVersion` that validates stored data.
- **Guard**: the route-level check that redirects to the earliest incomplete step.
- **Confirm_Dialog**: the shared modal in `src/ui/` used by Start over and by leaving navigation.
- **Verification_Report**: `docs/testing/s0c-verification.md`.

## Requirements

### Requirement 1: Dependencies and Node gate

1. THE sprint SHALL run every verification command on Node 24. The first command SHALL be `node --version`, and the sprint SHALL stop if the major version is not 24.
2. THE sprint SHALL add exactly `react-router`, `zustand` and `zod` as runtime dependencies, at versions chosen from the installed packages, and SHALL record version, purpose and licence of each in `docs/setup/getting-started.md`.
3. THE sprint SHALL add no other dependency.

### Requirement 2: Route table

1. THE app SHALL define one route per screen: `/`, `/assistant`, `/list`, `/discover`, `/start`, `/planning`, `/route`, `/navigate`, `/store/:storeId` and `/done`, from one Route_Table in `src/app/`.
2. THE Route_Table SHALL map each route to its Journey_Step, header step number and header variant, as in `screen-inventory.md` section 1 and section 2.
3. THE app SHALL show a not-found page with a link to `/` for any other URL, using existing `src/ui/` components.
4. THE app SHALL use `createBrowserRouter` and `RouterProvider` from `react-router`, with the existing AppShell, Header and Footer as the layout route.
5. EACH screen route SHALL render a labelled placeholder with one `h1` (the screen name) and one "Continue" action, replaced by real screens in later sprints.

### Requirement 3: Journey state machine

1. THE Journey_Machine SHALL be pure TypeScript with no React and no storage access.
2. THE Journey_Machine SHALL expose: the ordered step list; `isStepAllowed(completed, step)` (true only when every earlier step is complete); `earliestIncompleteStep(completed)`; `completeStep(completed, step)` (allowed only for an allowed step, otherwise unchanged); and `resetJourney()`.
3. WHEN a step is completed, THE Journey_Machine SHALL NOT drop earlier completed steps. WHEN an earlier step is completed again, later steps SHALL stay complete.
4. THE `done` step SHALL be allowed only when `navigate` is complete. `/store/:storeId` SHALL use the rules of `navigate`.
5. THE Journey_Machine SHALL have property tests (fast-check, already installed) for: completed set never contains a step whose predecessors are incomplete after any sequence of `completeStep` calls; `earliestIncompleteStep` is always an allowed step; `isStepAllowed` is monotonic.

### Requirement 4: Route guards

1. WHEN a shopper opens a route whose step is not allowed, THE Guard SHALL redirect (replace, not push) to the route of the earliest incomplete step.
2. THE `/` route SHALL always be allowed. A not-found URL SHALL not be guarded.
3. WHEN the route is `/store/:storeId` and the id is not a non-empty string of letters, digits, hyphens or underscores up to 64 characters, THE app SHALL show the not-found page.
4. THE Guard SHALL run on first load, on refresh, on Back and Forward, and after a restore.

### Requirement 5: Session store and persistence

1. THE Session_Store SHALL hold `completedSteps`, `selectedStoreId` (string or null) and `paused` (boolean), and the actions to complete a step, set the store id, set paused, and reset.
2. THE Session_Store SHALL save to `localStorage` under the key `mallwisp.session` with `schemaVersion: 1` after each change.
3. THE Session_Schema SHALL be a strict Zod schema. On load, THE app SHALL parse the stored JSON with it. Stored data that is not valid JSON, fails the schema, has another `schemaVersion`, or contains a completed set that breaks the Journey_Machine order SHALL be discarded.
4. WHEN stored data is discarded, THE app SHALL remove it, start a fresh session, and show a dismissible Notice: "We could not restore your saved session, so we started a new one." Nothing else SHALL be shown or logged from the stored text.
5. WHEN `localStorage` is unavailable or throws (private mode, quota), THE app SHALL keep working with an in-memory session and SHALL not throw.
6. THE stored data SHALL never be used before validation. No `dangerouslySetInnerHTML`, no `eval`.
7. THE persistence module SHALL accept a storage object so unit tests run in the Node test environment without a browser.

### Requirement 6: Start over

1. THE Header on every screen with a step number above 0 SHALL open the Confirm_Dialog when "Start over" is activated.
2. THE Confirm_Dialog SHALL use the title "Start over?", the message "This clears your list and journey on this device.", a primary button "Start over" and a ghost button "Cancel".
3. WHEN the shopper confirms, THE app SHALL reset the Session_Store, remove the stored session, and navigate to `/` (push).
4. WHEN the shopper cancels or presses `Esc`, THE dialog SHALL close and nothing SHALL change.
5. FOCUS SHALL move into the dialog on open, stay inside while open, and return to the Start over button on close.

### Requirement 7: Confirm_Dialog component

1. THE sprint SHALL add `src/ui/ConfirmDialog/` (component, CSS Module, test) built on the native `<dialog>` element with `showModal()`, following the `mwConfirm` preview and token rules.
2. THE component SHALL take `open`, `title`, `message`, `confirmLabel`, `cancelLabel`, `onConfirm` and `onCancel`, and SHALL link title and message with `aria-labelledby` and `aria-describedby`.
3. THE component SHALL be added to the Gallery with a trigger button.
4. THE component SHALL respect `prefers-reduced-motion` and the existing contrast tests SHALL still pass.

### Requirement 8: Header wiring

1. THE layout route SHALL pass `stepHref` to the Header so each completed step links to its route, closing S0b deviation D3.
2. THE layout route SHALL pass `onStartOver` to open the Confirm_Dialog.
3. THE brand link SHALL use client-side navigation to `/` without clearing the session.
4. THE progress links and brand link SHALL not reload the page.

### Requirement 9: Back and leaving navigation

1. THE browser Back button SHALL return to the previous step with session data kept.
2. WHEN the shopper leaves `/navigate` (or `/store/:storeId`) for a route outside the navigation group by Back, a header link or the brand link, THE app SHALL show the Confirm_Dialog "Pause your journey?" with the message "You can come back and resume where you left off." and buttons "Pause" and "Stay".
3. WHEN the shopper confirms, THE app SHALL set `paused` to true and continue the navigation. WHEN the shopper stays, THE navigation SHALL be cancelled.
4. Moving between `/navigate` and `/store/:storeId` SHALL not ask.

### Requirement 10: Welcome and placeholders

1. THE welcome placeholder SHALL offer "Start shopping" which completes `welcome` and opens `/assistant`.
2. Each other placeholder SHALL complete its step on "Continue" and open the next route. `/navigate` Continue SHALL open `/store/placeholder-store` after setting `selectedStoreId`, and the store placeholder Continue SHALL complete `navigate` and open `/done`.
3. THE `/done` placeholder SHALL offer "Start a new list" which resets the session and opens `/`.
4. PLACEHOLDERS SHALL be clearly marked as placeholders in visible text.

### Requirement 11: Document title and focus

1. EACH route SHALL set a distinct `document.title` of the form "<Screen name> - MallWisp".
2. AFTER a route change THE app SHALL move focus to the `h1` of the new screen so keyboard and screen reader users are not left on a removed element.

### Requirement 12: Accessibility and design fidelity

1. THE new UI SHALL meet WCAG 2.2 AA as the existing shell does, with visible focus, 44px touch targets on 390px and no horizontal scroll at 390px and 1280px.
2. THE Gallery and the real app SHALL show no console error and no CSP violation.
3. THE app SHALL import nothing from `design/` (decision 0007).

### Requirement 13: Tests

1. UNIT tests (Vitest, Node environment) SHALL cover: Route_Table completeness and order; Journey_Machine functions and the property tests of Requirement 3.5; Session_Schema accept and reject cases (wrong version, extra keys, wrong types, out-of-order completed set, not JSON); the persistence module with a fake storage (round trip, discard, throwing storage); the not-found and store-id check; ConfirmDialog markup.
2. END-TO-END tests (Playwright, mobile and desktop projects) SHALL cover: deep link to `/route` redirects to `/`; the full placeholder journey from `/` to `/done`; refresh on `/list` stays on `/list`; corrupted `mallwisp.session` value shows the notice and starts fresh; Start over cancel and confirm; Back from `/navigate` asks to pause (Stay keeps the page, Pause continues); a completed step in the header is a link and works; unknown URL shows not-found; document title and focus on route change.
3. EVERY test SHALL fail if the code it covers were reverted. No test SHALL only assert a static value.

### Requirement 14: Documentation and validation

1. THE sprint SHALL record decision `docs/decisions/0012-s0c-router-journey-choices.md` (router mode, store shape, persistence approach, dialog approach, placeholders, session contents).
2. THE sprint SHALL update `docs/setup/getting-started.md` (`src/app/` layout, new dependencies, how to add a route) and `docs/kiro-setup-overview.txt`, and replace the S0b statement that routing is not created.
3. THE sprint SHALL write the Verification_Report with command table (command, Node version, exit status), results per requirement group, a Not verified list (Netlify redirect delivery stays with I-16), and the state of S0b deviation D3.
4. THE sprint SHALL run `npm ci`, `npm run ci:build` and `npm run test:e2e` on Node 24 and report a command as passed only if it ran in this session and exited 0.
5. THE final tasks SHALL include the manual reminder: tick parent I-02 by hand only if I-02a, I-02b and I-02c are all ticked. The sprint SHALL tick I-02c only and SHALL NOT tick I-02.
