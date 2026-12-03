# S11 verification: owner changes before the I-15 sign-off

Date: 3 December 2026. Branch `feature/s11-owner-changes` (from `main` at `78f5153`), not committed. Windows, Node v24.22.3, Chromium only. Spec `.kiro/specs/s11-owner-changes`, decision 0029. No AI was used.

## Automated checks (all run in this session)

| Check | Result |
|---|---|
| `npm run ci:build` (typecheck, lint, unit tests, validate:data, build) | Exit 0. 128 test files, 1188 tests passed. validate:data OK, 0 warnings |
| `npm run check:sizes` | Initial JS 196.6 KB gzip (budget 200; was 194.8). Map chunk 246.6 KB (budget 600) |
| Playwright, affected specs (s11-owner-changes, navigation, navigation-a11y, route, motion, journey, discover) on mobile, desktop and tablet | First run: 224 passed, 11 failed, 2 skipped, in 28.8 min on a loaded machine. One failure was a wrong assumption in the new reveal test (fixed). The other 10 were timeouts. A rerun of the failed tests with 2 workers: 9 passed, 2 tablet timeouts; those 2 passed when run alone (1 worker). So every affected test passed at least once; the timeouts come from load (software WebGL on this PC), not from a wrong result |
| Full e2e suite | **Not run** (only the affected specs) |
| Bix face cutout (`npm run bix:cutout -- --pose face`) | Two files, 3.0 KB and 6.9 KB; the eight pose sprites and `manifest.ts` unchanged; sources unchanged |

New tests: `timing.test.ts`, `reveal-on-scroll.test.ts`, `CelebrateBix.test.tsx`, `product-photos.test.tsx`, `scripts/product-photos/photos.test.ts`, `returnToRoute` cases in `session-route.test.ts`, next-stop insertion in `plan-route.test.ts` and `navigation.test.ts`, BrandMark approved and placeholder, Discovery return mode, and `e2e/s11-owner-changes.spec.ts`.

## Not verified

- No real phone, Safari, Firefox, Edge, Samsung Internet or screen reader.
- The map camera moving to an added stop: the e2e test checks the order and the notice, not the camera.
- Visual comparison at 390 and 1280 px: only the new navigation option preview was looked at.

## Owner checks

1. **Bix face:** look at `design/previews/bix-cutouts.html` (last row). If it is right, set `approved: true` in `src/assets/bix/brand-mark.ts`.
2. **Product photos:** decide how to continue (see the report in the chat and decision 0029, "Open"). Nothing ships now.
3. **Phone navigation layout:** open `design/previews/09-navigate-phone-order.html`; pick P or S and 560 or 820.
4. **Planning timing:** try `/planning`; values are in `src/features/planning/timing.ts`.
5. **Route reveal, Switch store, completion Bix, the removed button and the next-stop rule:** try them in the app.
