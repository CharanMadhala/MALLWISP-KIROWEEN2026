# F3 verification: storefront stickers (roadmap F-03, part)
Date: 3 December 2026. Node v24.22.1. Mode: Final. Branch `feature/f3-storefront-stickers`. No push, no deploy, no live AI call. Logs: `.agents/f3-ci.log`, `.agents/f3-e2e.log`.

## Results

| Check | Result |
|---|---|
| `npm run ci:build` (typecheck, lint, unit tests, validate:data, build) | exit 0. 115 test files, 1131 tests passed (F1: 113 files, 1102 tests) |
| `npm run validate:data` | exit 0. 53 stores, 13 kiosks, 219 products in 20 categories; 467 nodes, 460 edges, 64 connectors, 91 places, 315 landmarks (212 pillars); 0 warnings, 0 notes |
| `npm run check:sizes` (after the gallery build run by e2e) | exit 0. Initial JS 193.6 KB gzip (budget 200; F1: 185.3); map chunk 246.0 KB gzip (budget 600); Bix 2.5D lazy chunk 236.2 KB (informational); Three.js in the production build: no |
| `npm run test:e2e` (mobile 390, desktop 1280, tablet 768) | exit 0. 531 passed, 87 skipped (explicit-run screenshot specs and project-specific skips), 0 failed |
| Axe specs in that run | `quality-a11y.spec.ts` (2 tests on each of the 3 projects, 6 passed) and the axe step of `tablet-journey.spec.ts` (1 passed). No serious or critical violations |
| `F3_SHOTS=1 npx playwright test sticker-screenshots --project=mobile --project=desktop` | 4 passed; 10 screenshots |

First full e2e run: 4 failures, all axe `color-contrast` on the planning screen, from the 48px badge name (ink text with no background on the midnight lane). Fixed by giving the small name its own white label (`BadgeSticker.module.css`); the targeted rerun (124 passed) and the final full run above passed.

Firefox and WebKit were not run (opt-in, unavailable on the dev host, see S10).

## What changed
- `src/ui/StoreSticker/sticker-style.ts`: the single switch (`ACTIVE_STICKER_STYLE = 'detailed'`, `SMALL_STICKER_STYLE = 'badge'`).
- `StoreSticker.tsx` now takes `storeId`, `name`, `group`, `size` (`lg`, `md`, `sm`); `sm` (48px) draws the badge.
- Wired into `PlanningView`, `RouteSummaryView`, `NavigationView` (Store reached), `StoreView` and `DoneView` (completion rows with a store). Discovery tiles unchanged (decision 0027, choice 4).
- Unit tests: `StoreSticker.test.tsx` (style per size, fallback category) and a `DoneView` test (sticker only on rows with a store).
- `e2e/sticker-screenshots.spec.ts` (explicit run, `F3_SHOTS=1`).

## Screenshots (`docs/testing/f3-screenshots/`)
`{mobile,desktop}-comparison-<n>of<m>.webp` (the `stickers.html` page, downscaled and split into parts: desktop 2, mobile 4), `{mobile,desktop}-planning.webp`, `-route.webp`, `-store.webp`, `-done.webp`. On phones the route and completion rows hide the sticker by design. The planning shot catches the stop while it slides in, so its label looks faded. Files are WebP (quality 70 to 80) to keep the folder under 3 MB; `e2e/sticker-screenshots.spec.ts` writes full-size PNGs when re-run, so compress them again before committing.

## Owner checks left
1. Which style to keep (one change in `sticker-style.ts`).
2. Whether discovery tiles should show the store sticker.
3. Real phone readability of names at 48px (automated checks only cover contrast and layout).

## Open items
- F-03 stays unticked: the loading backdrop is not built.
- Initial JS headroom is about 6 KB; lazy-load the detailed sticker if a later sprint needs room.
- The independent review is left for the orchestrator.
