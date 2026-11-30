# S0c Verification Report

Sprint S0c (`s0c-router-journey`), roadmap sub-entry **I-02c** only. Mode: Initial.

**Scope.** This report covers I-02c only. The parent I-02 stays unticked in `docs/roadmap.md` (see section 7).

**Environment.** Linux sandbox. Node **v24.22.1** (installed with nvm). `node --version` was the first verification command and reported major 24. Every result below ran on this Node version in this session.

## 1. Commands

| Command | Node | Exit | Notes |
|---|---|---|---|
| `node --version` | v24.22.1 | 0 | Major 24 |
| `npm ci` | v24.22.1 | 0 | 0 vulnerabilities |
| `npm run ci:build` | v24.22.1 | 0 | typecheck clean, lint clean (0 warnings), Vitest 5.1.2: 31 files, 210 tests passed, `validate:data` stub, `vite build` |
| `npm run test:e2e` | v24.22.1 | 0 | 122 passed, 2 skipped, in the `mobile` (390 x 844) and `desktop` (1280 x 800) projects. Skipped: the touch tap test in `desktop` (needs a touch device, S0b) and the header step link test in `mobile` (the progress list is replaced by compact text at 900px and below, S0b design) |

Baseline before any change (task 1.2): `npm ci`, `npm run ci:build` (142 tests) and `npm run test:e2e` (81 passed, 1 skipped) all exited 0 on the same Node version.

The e2e web server builds with `npm run build:gallery` and serves `dist-gallery/`. Specs: `smoke`, `shell`, `csp`, `gallery`, and the new `journey`.

## 2. Results per requirement group

| Req | Result | Evidence |
|---|---|---|
| 1 Dependencies and Node gate | Pass | Node 24 checked first. Added only `react-router` 8.5.3, `zustand` 5.1.0, `zod` 4.6.7 (all MIT, read from the installed `package.json` files). `package-lock.json` changed only for these and their dependencies, and `npm ci` passes. Recorded in `docs/setup/getting-started.md` |
| 2 Route table | Pass | `route-table.test.ts` (ten routes, order, header step, variant, distinct titles). Not-found page for other URLs. `createBrowserRouter` with `RootLayout` (AppShell, Header, Footer) as the layout route. Each screen shows one `h1` and one action (`journey.spec.ts` walks all ten) |
| 3 Journey machine | Pass | `journey.test.ts`: examples plus three fast-check properties (valid set after any sequence, earliest incomplete step is allowed, monotonic). No React and no storage in `journey.ts` |
| 4 Guards | Pass | `guards.test.ts` (redirect, null, 404 for a bad id). e2e: deep link to `/route` redirects to `/`, redirect uses replace (Back does not return), refresh on `/list` stays, invalid store id shows not-found |
| 5 Session and persistence | Pass | `session-schema.test.ts` (wrong version, extra keys, wrong types, bad id, out of order, not JSON), `session-persistence.test.ts` (round trip, discard and key removal, throwing `getItem`, `setItem`, `removeItem`), `session-store.test.ts`. e2e: corrupted, wrong-version and out-of-order sessions show the notice, remove the key and start fresh; the notice is dismissible |
| 6 Start over | Pass | e2e: Cancel and Esc change nothing and focus returns to the Start over button; Confirm clears the stored session and opens `/`; later deep links redirect again |
| 7 ConfirmDialog | Pass | `ConfirmDialog.test.tsx` (markup, `aria-labelledby`, `aria-describedby`, button variants). Gallery section with trigger and a gallery e2e test (opens on Cancel, Tab wraps, Esc closes, focus returns). Existing contrast and reduced-motion tests pass |
| 8 Header wiring | Pass | e2e (desktop): the completed step "Describe" is a link to `/assistant`, the current step is not a link, and the click opens the route with no reload (a `window` marker survives). The brand link opens `/` without a reload or clearing the session |
| 9 Back and leaving navigation | Pass | e2e: Back from `/navigate` asks "Pause your journey?"; Stay keeps the page and `paused` false; Pause continues and stores `paused: true`; the brand link asks too; `/navigate` to `/store/:id` and back does not ask; Start over from inside the group does not ask; the final Continue to `/done` does not ask |
| 10 Welcome and placeholders | Pass | e2e walks `/` to `/done`, checks each URL and heading, the stored session at the end (8 completed steps, `placeholder-store`), and "Start a new list" resets and clears storage. Placeholder text is visible |
| 11 Title and focus | Pass | e2e: each route sets `<Screen name> - MallWisp` and focus is on the `h1` after a route change |
| 12 Accessibility and design | Pass with a note | No horizontal scroll with the dialog open at 390 and 1280, dialog buttons at least 44px tall (e2e, both projects). No console error and no CSP violation on journey screens and both dialogs (`csp.spec.ts`, new test). Nothing imports from `design/`. Note: no automated screen reader pass was run |
| 13 Tests | Pass | Unit tests listed above; e2e cases of 13.2 all present in `journey.spec.ts`. Revert checks in section 4 |
| 14 Documentation | Pass | Decision 0012, `getting-started.md` and `kiro-setup-overview.txt` updated, this report. Routing statements from S0b removed |

## 3. Preview comparison (task 7.1)

Method: a throwaway script outside the repository (`.agents/compare/s0c-dialog.mjs`, not committed, screenshots not committed) opened the real Start over dialog and the `mwConfirm` dialog of `design/previews/components.html` through `file://` at 390px and 1280px and compared computed styles.

| Probe | 390 | 1280 | Real value |
|---|---|---|---|
| Dialog width, centred | Same | Same | 359px and 440px |
| Ink base fill and radius | Same | Same | rgb(17, 17, 17), 12px |
| Face fill, border, radius, padding, gap | Same | Same | white, 2px ink, 12px, 24px, 16px |
| Face offset | Same | Same | translateY(-4px) |
| Title | Same | Same | Space Grotesk 600 24px |
| Message | Same | Same | 16px, rgb(90, 90, 90) |
| Buttons (height, fill) | Same | Same | Cancel 50px white, Start over 50px lilac |
| Scrim | Same colour | Same colour | ink at 55%; real is serialised as `color(srgb 0.0667 ... / 0.55)`, preview as `rgba(17, 17, 17, 0.55)` |

No horizontal scroll and no console error in the real page at either width. Only pixel-level appearance was not compared (the preview's external font and icon script do not load offline).

The pause dialog is the same component with different text, so it uses the same styles.

## 4. Revert checks (task 6.2)

Each change was made in a working copy, the tests were run, and the file was restored. The restored tree is what was committed.

| Code reverted | Result |
|---|---|
| Guard check disabled (`if (false)` instead of `isStepAllowed`) | `journey.spec.ts` (desktop) failed with 3 `toHaveURL` errors |
| Out-of-order check removed from the schema | 2 tests in `session-schema.test.ts` and 1 in `session-persistence.test.ts` failed; the first e2e run still passed, so the e2e case "steps out of order" was added, and it then failed with the check removed |
| Start over confirm without `reset()` | 1 `journey.spec.ts` test failed |
| Extra: `z.config({ jitless: true })` removed | 2 `csp.spec.ts` tests failed (`script-src eval` violation) |

## 5. Bundle size (task 7.1)

| Asset | S0b | S0c | Budget |
|---|---|---|---|
| JavaScript | 227.27 kB, 71.71 kB gzip | 415.81 kB, **129.39 kB gzip** | 200 KB gzip, **not breached** |
| CSS | 15.22 kB, 3.78 kB gzip | 16.57 kB, 4.05 kB gzip | none stated |

The growth is `react-router` and `zod`. The 200 KB budget leaves about 70 KB gzip for the screens that follow, so later sprints should watch it.

## 6. Configuration checks

| Check | Result |
|---|---|
| `dist/` search for `gallery` | 0 files |
| `dist/index.html` inline script, `<style>`, `style=` | 0 |
| `data:` in built CSS | 0 |
| `eval(` in built JS | 0 |
| `git diff main..HEAD` on `design/`, `raw_references/`, `.kiro/steering/`, `.kiro/skills/`, `.kiro/hooks/`, `netlify.toml` | No change |

## 7. S0b deviation D3

**Closed.** Completed journey steps are links with real routes. `journey.spec.ts` ("a completed step in the header is a link that opens its route without a reload", desktop) shows the link, its `href`, the absent link on the current step and the client-side navigation. On phones the progress list is hidden by the S0b design, so the link form is visible from 901px up.

## 8. Findings during the sprint

- Zod 4 tests `new Function` at first parse, which the CSP reports as a violation. Fixed with `jitless: true`. Found by the new CSP e2e test.
- Location state was an unsafe way to skip the pause prompt: Back replays the state of the history entry. Replaced by a flag that lives only during the `navigate` call (decision 0012).
- Zustand's `useStore` reads the initial state in a server render, so unit tests cannot show completed-step links. They are covered by `route-table.test.ts` and e2e.

## 9. Not verified

- Netlify redirect delivery for deep links (`/*` to `/index.html`) on the hosted site. Vite preview serves the fallback in tests. Stays with I-16.
- Real devices, screen readers and browsers other than Chromium.
- Pixel-level screenshots against the preview (only computed styles were compared).
- Behaviour of the saved session across two tabs.

## 10. Roadmap and parent I-02

I-02a, I-02b and I-02c are all ticked after this sprint. The owner can now tick the parent I-02 by hand. This sprint did not tick it.
