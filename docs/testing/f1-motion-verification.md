# F1 verification: motion (roadmap F-01, motion part)
Date: 3 December 2026. Node v24.22.1. Mode: Final. Branch `feature/f1-motion`. No push, no deploy, no live AI call, no new dependency. Logs: `.agents/f1m-ci.log`, `.agents/f1m-e2e-{mobile,desktop,tablet}.log`.

## Results

| Check | Result |
|---|---|
| `npm run ci:build` | exit 0. 123 test files, 1162 tests passed (baseline 115 files, 1131 tests) |
| `npm run validate:data` | OK, 0 warnings |
| `npm run build:gallery` then `npm run check:sizes` | OK. Initial JS 194.8 KB gzip (baseline 193.6, limit 200); map chunk 246.6 KB; PlanningScene, FloorTransition and Celebration lazy chunks 0.5 to 0.6 KB each; no Three.js in production |
| `npm run test:e2e`, run per project | mobile 187 passed, 31 skipped; desktop 185 passed, 33 skipped; tablet 186 passed, 32 skipped; 0 failed. Includes both axe specs and the new `e2e/motion.spec.ts` (9 tests per project) |

Skipped tests are explicit-run screenshot specs and project-specific skips. Firefox and WebKit were not run.

## What was built
Screen change (180 ms fade plus 8 px slide, not on first load); lazy planning scene (store lane scroll, Bix glide one step per real stage, segments from `segmentStates`); lazy lift scene after a confirmed floor change (doors, Bix rises or descends, label change); checkpoint hop and pulse of the map marker, panel hop and step highlight; 500 ms camera ease for floor change, reset and zoom and rotate buttons; sparkles on Done and small on purchase; chip and badge micro-interactions on the press timings; cues `purchased`, `floor-transition`, `turn`, `resumed`, `empty` emitted by real screens (resolves `f1-semantic-review.md` item 1). Choices and the Proposals list: decision 0028.

## Evidence that the tests catch a revert
Unit: constants tied to `tokens.css`, stage mapping, easing and hop maths, cue selection, a wiring guard on the screen sources. e2e: the scene test ids and `data-screen-transition` only exist with the code; reduced-motion tests assert `animationName: none` and zero running animations. Not run: an actual revert experiment.

## Not built or limited
Per-segment route highlight; no SVG fallback map exists so the camera ease is Three only; no auto-pan to the route; the cues have no visible companion on Store, Navigation and the empty screens because the companion yields to their own Bix (documented, decision 0028). Motion feel on a real phone is not judged by tests.

## Owner checks left
Feel of the lift scene and the camera ease on a phone; whether the sparkles should fade out; the Proposals list.

## Screenshots
Spec `e2e/motion-screenshots.spec.ts` (`F1_SHOTS=1`) writes PNG frames to `docs/testing/f1-motion-screenshots/`; they are compressed to WebP in the next feature.
