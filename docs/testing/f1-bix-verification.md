# F1 verification: Bix companion (roadmap F-01, part)
Date: 3 December 2026. Node v24.22.1. Mode: Final. Branch `feature/f1-bix-companion`. No push, no deploy, no live AI call. Logs: `.agents/f1-ci.log`, `.agents/f1-e2e.log`.

## Results

| Check | Result |
|---|---|
| `npm run ci:build` (typecheck, lint, unit tests, validate:data, build) | exit 0. 113 test files, 1102 tests passed (S10: 107 files, 1072 tests) |
| `npm run validate:data` | exit 0. 53 stores, 13 kiosks, 219 products in 20 categories; 467 nodes, 460 edges, 64 connectors, 91 places, 315 landmarks (212 pillars); 0 warnings, 0 notes |
| `npm run build:gallery` then `npm run check:sizes` | exit 0. Initial JS 185.3 KB gzip (budget 200; S10: 181.4); map chunk 246.0 KB gzip (budget 600); Bix 2.5D lazy chunk 236.2 KB gzip (informational, budget 600); Three.js in the production build: no |
| `npm run test:e2e` (mobile 390, desktop 1280, tablet 768, all three projects) | exit 0. 531 passed, 81 skipped (explicit-run screenshot specs and project-specific skips), 0 failed. Includes the axe specs `quality-a11y.spec.ts` and `navigation-a11y.spec.ts` and the new `bix-companion-demo.spec.ts` (3 tests per project) |

Firefox and WebKit were not run (opt-in, unavailable on the dev host, see S10).

## What was built in this part
- `bix-companion.html` (gallery build only, added to the `vite.config.ts` gallery inputs): options A and B side by side, switchers for state, pose (8) and expression (3 plus none), light and night surface, and cards for C and D saying "On hold: needs owner-supplied assets".
- Option B (`src/features/bix/dev/Bix25D.tsx`, lazy, react-three-fiber): card plane, white outline plane, flat ink shadow plane (no blur), tilt towards the pointer (max 8 degrees, damped), soft parallax, slow bob, `frameloop="demand"`, timer repaints skipped while the tab is hidden, static under `prefers-reduced-motion`, text note when WebGL is missing. Same approved sprites through `resolveBixSpriteAsset`.
- The app does not switch to B. Production contains no Three.js from this (`check:sizes` prints "Three.js in production build: no"; `boundaries.test.ts` now also checks that nothing outside `src/features/bix/dev` imports the preview).
- `scripts/check-sizes.mjs` prints the Bix 2.5D chunk size; the existing checks are unchanged.
- Screenshots: `docs/testing/f1-screenshots/{mobile,tablet,desktop}-demo-{light,night}.png` (run with `F1_SHOTS=1 npx playwright test bix-companion-screenshots`).

## Owner checks left
1. The real phone feel of the motion (companion glide and idle, option B tilt). Automated tests cannot judge it.
2. The choice between options A, B, C and D (C and D need owner-supplied assets).
3. The "Hide Bix" wording in the footer and the navigation More actions sheet.
4. Sprite placement on busy screens where the companion hides (it hides when no free spot exists, by design).

## Open items
- In the option B preview, the card colour is slightly darker than the token colour (colour management of the flat materials in WebGL). Only affects the dev page; not corrected.
- Options C and D are on hold. F-01 stays unticked: other F-01 motions are not built.
- No Firefox or WebKit run for the new page.
- Independent review (v1, `docs/testing/f1-semantic-review.md`): APPROVED. The reviewer ran typecheck, lint, 1102 unit tests and the new e2e spec on mobile; it relied on this report for tablet, desktop, axe and `check:sizes`.
- Cues `purchased`, `floor-transition`, `turn`, `resumed` and `empty` are mapped and unit tested, and are now emitted by the real screens (see `docs/testing/f1-motion-verification.md` and decision 0028). Store, Navigation and the empty list, discover and route screens already show their own Bix, so the companion yields there and no extra sprite appears; the cues keep state correct and testable.
- The idle look-around timer is now cleared on unmount (review item 2); re-checked with typecheck, lint and the unit tests.
