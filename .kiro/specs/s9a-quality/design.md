# S9a Design: End-to-end testing and responsive pass
Roadmap: I-15. Mode: Initial.

## 1. Approach
Tests only plus minimal fixes. New specs under `e2e/` reuse `e2e/trip-support.ts` (console-error watcher, session reader). Existing specs stay.
- `e2e/quality-journey.spec.ts`: the full unseeded journey and the error paths.
- `e2e/quality-a11y.spec.ts`: axe scan per screen (seeded sessions to reach each screen), keyboard-only walk, reduced motion, tap targets, focus rings.
- `e2e/quality-perf.spec.ts` (explicit-run, like `map-perf.spec.ts`): throttled-Chromium LCP and frame-rate proxy; writes `docs/testing/s9a-perf.json`.
- Unit: route-count and tap-label helpers; exit-skip behaviour in `src/domain/navigation`; store position helper.

## 2. Dependency
`@axe-core/playwright` as a devDependency (MPL-2.0, test-only, never bundled). Recorded in decision 0024 and the README licence list if one exists.

## 3. Fix policy
A defect found is fixed with the smallest change and a regression test. Anything needing redesign is listed under "Open items" in the verification report.

## 4. Review-note decisions
- Exit: `guideToExit` marks stores dropped from the order as skipped, so Done tiles and "Still on your list" are consistent.
- Stop N of M: N is the position among routed stores (reached plus remaining, excluding skipped, facility and exit stops); M is that count.

## 5. Measurement
Initial JS and map chunk via `npm run check:sizes`; route calculation timed in a Vitest or Node script over the real graph with 8 stops; Bix sprite sizes from `src/assets/bix`; LCP and fps are proxies (CPU 4x throttle, Slow 4G), labelled as such.
