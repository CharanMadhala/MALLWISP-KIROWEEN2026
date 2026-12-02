# S10 verification: closing the Initial Mode gaps, roadmap I-15 and I-16a
Date: 3 December 2026. Node v24.22.1. Mode: Initial. Branch `feature/s10-initial-gaps`. No push, no deploy, no live AI call, no Netlify login, link, init or deploy. Numbers below are copied from the logs in `.agents/s10-logs/` (`final-*.log`).

## Results

| Check | Result |
|---|---|
| `npm run ci:build` (typecheck, lint, unit tests, validate:data, build) | exit 0. 107 test files, 1072 tests passed (S9a: 105 files, 1057 tests) |
| `npm run validate:data` | exit 0. 53 stores, 13 kiosks, 219 products in 20 categories; 467 nodes, 460 edges, 64 connectors, 91 places, 315 landmarks (212 pillars); 0 warnings, 0 notes |
| `npm run check:sizes` | exit 0. Initial JS 181.4 KB gzip (budget 200); map chunk 245.3 KB gzip (budget 600); no Three.js in the initial bundle |
| `npx playwright test --project=mobile` (390 x 844) | exit 0. 170 passed, 24 skipped, 0 failed |
| `npx playwright test --project=desktop` (1280 x 800) | exit 0. 168 passed, 26 skipped, 0 failed |
| `npx playwright test --project=tablet` (768 x 1024, touch) | exit 0. 169 passed, 25 skipped, 0 failed |
| `npm run test:e2e:cross` (Firefox, WebKit) | exit 1. **Could not launch.** 344 failed, 44 skipped, 0 passed. Every failure is `browserType.launch: Host system is missing dependencies to run browsers`. **No Firefox or WebKit result exists.** This is not a pass |

Skips are the explicit-run screenshot and perf specs and tests limited to one project by design (phone-only sheet and tap-target tests, the 901 px header test).

Playwright's Firefox and WebKit are its own builds. Even where they launch, they are not real Safari, not iOS and not a phone. They cannot replace the owner's device checks.

## What S10 added

- **Tablet:** `tablet` project and `e2e/tablet-journey.spec.ts` (overflow, two-column discovery grid, compact step header, route summary, navigation panel, done, axe serious and critical). No app defect found at 768 px. Details: `docs/testing/s10-cross-browser.md`.
- **Bix on the map:** friendly-wave sprite at the last confirmed node only, hidden alt-text element, runtime fallback to the disc, reduced motion static. No SVG fallback renderer exists, so there is no marker there (decision 0025 point 3).
- **Frame rate:** see the next section.
- **Walking totals:** relocate adds the shortest walk between the two confirmed positions; 5 new unit tests (4 failed on the old code) and an e2e assertion on the Navigation relocate test (walking 0 before, above 0 after). No stored-shape change. The value is a lower bound.
- **Disconnected-route seam:** the spec now uses the `no-connectors` patch, has a control check, and fails with the seam off. `grep -R mallwisp-test-seam dist` found no match.
- **README:** setup, scripts, layout, testing and browser notes, credits and licences. No `LICENSE` file; the reference mall is not named.
- **Local readiness (I-16a):** `docs/deployment/local-readiness.md`.
- **Lock file cleanup:** only 48 additions against the pre-S9a lock.

## Map frame rate (PROXY, not a phone)

Headless Chromium, software GL (SwiftShader), 4x CPU throttle, stacked floors, dev map page, median of three runs. Data: `docs/testing/s10-perf.json`. These numbers cannot say whether a real phone meets the budget.

| Case | Before | After |
|---|---|---|
| Pixel ratio 1 | 21.15 fps | 21.18 fps |
| Pixel ratio 2 | 8.15 fps | 9.31 fps |
| First frame, ratio 1 | 482 ms | 457 ms |
| Draw calls, triangles | 67, 15,644 | 67, 15,644 |

**30 fps was not reached in this proxy.** The scene is fill-rate bound. Kept: adaptive resolution while moving, only above pixel ratio 1. Rejected experiments and reasons are in decision 0025 point 4. "Before" was measured before the sprite commit; the sprite adds no draw call. The S9a proxy figures (23.2 fps unthrottled, 14.2 fps at 4x) were a different method and are not comparable.

## Netlify local checks (I-16a)

From `docs/deployment/local-readiness.md`, run with the Netlify CLI 27.22.0 offline (local emulation, not Netlify's edge):

- `netlify build --offline`: passed; functions `extract`, `health`, `location` bundled.
- `netlify serve --offline`: headers (CSP, nosniff, Referrer-Policy, X-Frame-Options) present on `/`, `/route` and an asset; SPA redirect answers 200 for deep links; health, extract and location functions behave as documented (location guards reject unknown ids).
- Browser journey through the served build: 0 CSP violations; `netlify.toml` unchanged.
- Emulator adds page headers to function responses; production is documented not to. Unverified until a preview deploy.
- Not run: login, link, init, deploy, any live AI call.

## Owner checks left

1. Map frame rate on a real mid-range phone (30 fps budget).
2. Real phones: touch, tap targets, sheets, keyboard overlap.
3. Real Safari and iOS Safari 16 or newer; also Samsung Internet and Edge.
4. Firefox and WebKit through `npm run test:e2e:cross` on a machine where they launch (`npx playwright install --with-deps firefox webkit`).
5. A screen reader pass (axe finds no serious or critical issue, which is not the same).
6. Visual review of the screens against the previews, including the Bix marker on the map.
7. The owner declaring Initial Mode complete.
8. I-16b: preview deploy and the unverified Netlify facts (function timeout, credit quota, rate-limit availability, client IP header, India latency, Node runtime).
9. I-17b: the live AI check, which needs the owner's key.
10. Confirm the README Plinth credit line ("uiverse-astronaut", taken from component snippets because `DESIGN.md` has none).
11. Decide what to do with `scripts/author-data/` (kept; not deleted).
12. Licence choice and the publishing checklist in `raw_references/2026-12-02_handover-4.md` section 7.

## Open items

- No SVG fallback map when WebGL is missing (a notice and the steps list only).
- Firefox and WebKit results do not exist.
- Walking totals are a lower bound when the shopper walks further than the shortest path.
- The function-response header difference between emulator and production.
