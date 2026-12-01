# S9a verification: end-to-end testing and responsive pass, roadmap I-15
Date: 3 December 2026. Node v24.22.1. Mode: Initial. Browser: Chromium only (the owner agreed). No push, no deploy, no live AI call.

## Results
All commands below were run on Node 24 on branch `feature/s9-quality`.

| Check | Result |
|---|---|
| `npm run ci:build` (typecheck, lint, 105 unit files with 1057 tests, validate:data, build) | exit 0 |
| `npm run validate:data` | exit 0 (53 stores, 13 kiosks, 219 products, 467 nodes, 0 warnings) |
| `npm run test:e2e` (mobile 390x844 and desktop 1280x800) | 334 passed, 46 skipped (explicit-run screenshot and perf specs), 0 failed |
| `npm run check:sizes` (after `npm run build` and `npm run build:gallery`) | exit 0 |

Flaky result, both outcomes: the first full `test:e2e` run had 1 failure, 333 passed: the keyboard-only journey on mobile stayed on `/route` because the Enter key was pressed while the Start button was still blocked by a recalculation. The spec now waits for the button to be unblocked. The spec then passed 3 of 3 isolated reruns and the second full run (334 passed, 0 failed). This is a test timing fix, not an app change.

New specs (each runs at both viewports; a console error or page error fails every test):
- `e2e/quality-journey.spec.ts`: Welcome to `/done` with no seeded session using the demo prompt (AI blocked, demo fallback), every item chosen, a pillar start, planning, route, every checkpoint confirmed, every item ticked, store visits complete, summary checked; error paths: AI unavailable (text kept, demo list works), ambiguous location (candidates, no route until confirmed), disconnected route (lifts, escalators and stairs removed from the graph: message shown, no navigation), invalid saved session (notice, fresh start), refresh mid-journey.
- `e2e/quality-a11y.spec.ts`: axe (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`) on Welcome, not found, Assistant, list, discovery, start (input, candidates, confirmation), planning, route, navigation, the actions sheet, a store checklist, completion and the paused state. No serious or critical violation; no rule disabled.
- `e2e/quality-access.spec.ts`: reduced motion (no running infinite animation, every transition 1 ms or less, on all those screens); tap targets of at least 44 x 44 px at 390 wide (hit area measured, so the invisible `::after` extensions count; inline links in text and controls covered by a modal are not measured); focus rings of at least 3 px and 3:1 contrast on every control reached with Tab; keyboard-only journey from Welcome to `/done`.
- `e2e/quality-perf.spec.ts`: explicit run (`S9_PERF=1`), writes `docs/testing/s9a-perf.json`.
- Unit: `remove-guard.test.ts`, `tap-label.test.ts`, and additions to `navigation.test.ts` (exit marks stores skipped, `storePosition`).

Defects found and fixed (details and reasons in decision 0024): label in name on the brand link and floor buttons (axe `label-content-name-mismatch`, serious); an ARIA list with a non-list child; waiting stops on the planning screen below 4.5:1 contrast; 40 px hit areas on chips and tabs and smaller ones on the brand link, "Details" and the not-found links; 1 px focus rings on plain links and `summary`. Review notes closed: remove-stop guard and tap-label cap unit tested; "Guide me to an exit" marks the dropped stores as skipped; "stop N of M" counts routed stores only.

## Budgets
Budgets from `engineering-practices.md` section 7.

| Metric | Budget | Measured | Method |
|---|---|---|---|
| Initial JavaScript (gzipped, no map) | 200 KB or less | 181.3 KB | `npm run check:sizes` on the production build; no Three.js in it |
| Map chunk (lazy, gzipped) | 600 KB or less | 243.7 KB | `npm run check:sizes` |
| Route calculation, 8 stops | under 100 ms | median 1.17 ms, max 1.73 ms (467 nodes) | `src/domain/routing/real-data.test.ts` on the real graph, Node 24 on a server CPU; not a phone |
| Bix sprites | under 100 KB each | largest 86.4 KB (`bix-flying-wave-1024.webp`); all others under 55 KB | file sizes in `src/assets/bix` |
| Largest Contentful Paint | 2.5 s or less on a mid-range phone over 4G | **PROXY** 1.8 s welcome cold load; 0.7 s, 0.7 s and 1.2 s on the next screens | Throttled headless Chromium (CPU 4x, Slow 4G 1.6 Mbit/s and 150 ms latency, 390 px); `docs/testing/s9a-perf.json`. Not a phone. |
| Map frame rate while panning | 30 fps or more on a mid-range phone | **PROXY** 23.2 fps at no throttle and 14.2 fps at 4x CPU, WebGL renderer | Same spec; a mouse drag of 3 s on `/navigate`, software GL (SwiftShader), mouse events sent through the test driver. Not a phone. |

The frame-rate proxy is below 30 fps. It cannot tell whether a real phone meets the budget (software GL is slower than a phone GPU; earlier S3 runs of the map alone reached 29.5 to 43 fps in active-only mode across the same throttles). It is listed under Open items, not claimed as a pass or a fail.

## Open items
1. Map frame rate: the proxy is 23 fps (no throttle) and 14 fps (4x CPU). The budget needs a real phone (owner check 1). If a phone is below 30 fps, the first levers are the S3 findings (active-only floors, device pixel ratio cap), then the SVG fallback.
2. The 561 to 820 px (tablet) breakpoint was not exercised by the new specs, which use the two project viewports. Existing specs cover its layout rules indirectly.
3. Axe and the focus-ring check are heuristics for what they test. The tap-target probe skips controls covered by a modal or the paused veil.
4. The disconnected-route spec rewrites the built `graph-*.js` chunk by string match, so a bundler output change can break the spec (decision 0024 item 6).
5. The planning stage "waiting" stops are now more visible (70% opacity); the original look was lighter. The preview was changed to match. Owner may reconsider in F-01.
6. There is no `README.md` yet, so the MPL-2.0 licence of the dev dependency `@axe-core/playwright` is recorded only in decision 0024.
7. I-16 (deployment readiness) is not started and is not part of S9a.

## Owner checks left
These cannot be done here and are not claimed:
1. Real phones: Android and iPhone over mobile data, including map frame rate and LCP against the budgets above.
2. Safari and iOS Safari (16 or newer).
3. Firefox.
4. Edge.
5. Samsung Internet.
6. A screen reader pass (for example TalkBack and VoiceOver) on the journey and the steps list.
7. Visual review of the screens at 390 and 1280 against the previews (already compared by eye in earlier sprints; the S9a changes touch the brand link height, planning waiting opacity, chip and tab hit areas only).
8. The owner declares Initial Mode complete. Nothing in S9a does this.

## Not tested
Other browsers; real devices; screen readers; live AI; deployment; WebGL context loss on a real device (the WebGL-unavailable fallback is covered by existing specs).
