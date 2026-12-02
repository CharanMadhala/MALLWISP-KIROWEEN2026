# F1 verification: motion (roadmap F-01, motion part)
Date: 3 December 2026. Node v24.22.1. Mode: Final. Branch `feature/f1-motion`. No push, no deploy, no live AI call, no new dependency. Final run on the commit that closes this feature. Logs: `.agents/f1m-ci-final.log`, `.agents/f1m-e2e-full.log`.

## Results

| Check | Result |
|---|---|
| `npm run ci:build` | exit 0. 123 test files, 1162 tests passed (baseline 115 files, 1131 tests); typecheck, lint, validate:data and build included |
| `npm run validate:data` | OK, 0 warnings |
| `npm run build:gallery` then `npm run check:sizes` | OK. Initial JS 194.8 KB gzip (baseline 193.6, limit 200); map chunk 246.6 KB; PlanningScene, FloorTransition and Celebration lazy chunks 0.5 to 0.6 KB each; no Three.js in production |
| `npm run test:e2e` (one full run, all three projects, 7 min 11 s) | exit 0. 558 passed, 96 skipped, 0 failed. Includes both axe specs and `e2e/motion.spec.ts` (9 tests per project) |

Skipped tests are explicit-run screenshot specs and project-specific skips (earlier per-project runs also passed: mobile 187, desktop 185, tablet 186). Firefox and WebKit were not run.

## What was built
Screen change (180 ms fade plus 8 px slide, not on first load); lazy planning scene (store lane scroll, Bix glide one step per real stage, segments from `segmentStates`); lazy lift scene after a confirmed floor change (doors, Bix rises or descends, label change); checkpoint hop and pulse of the map marker, panel hop and step highlight; 500 ms camera ease for floor change, reset and zoom and rotate buttons; sparkles on Done and small on purchase; chip and badge micro-interactions on the press timings; cues `purchased`, `floor-transition`, `turn`, `resumed`, `empty` emitted by real screens (resolves `f1-semantic-review.md` item 1). Choices and the Proposals list: decision 0028.

## Revert experiments
Each change was applied locally, the named test run, then restored with `git checkout`. Results:

| Reverted | Test | Result |
|---|---|---|
| Navigation cue call commented out (`useBixCue(navigationCue(`) | `cue-wiring.test.ts` | First try passed (the guard matched the commented line). Fixed: the guard now strips comments. Second try: fails (1 failed, 2 passed) |
| Easing cubic changed (`4 * x^3` to `2 * x^3`) | `camera-ease.test.ts` | First try did not fail on the easing, only a duration change was caught. Fixed: added exact values at 0.25 and 0.75. Second try: fails |
| Camera ease 500 ms changed to 900 ms | `camera-ease.test.ts` | Fails (duration range test) |
| Hop lift formula `4 *` changed to `2 *` | `checkpoint-motion.test.ts` | Fails. Setting `HOP_HEIGHT_M` to 0 passes, because the test compares against the constant itself |

Two weak tests were found and strengthened in this feature. Not reverted: the e2e scene test ids and reduced-motion assertions (covered by running the specs, not by a revert).

## Not built or limited
Per-segment route highlight; no SVG fallback map exists so the camera ease is Three only; no auto-pan to the route; the cues have no visible companion on Store, Navigation and the empty screens because the companion yields to their own Bix (documented, decision 0028). Motion feel on a real phone is not judged by tests.

## Owner checks left
Feel of the lift scene and the camera ease on a phone; whether the sparkles should fade out; the Proposals list.

## Screenshots
`docs/testing/f1-motion-screenshots/` (WebP, 16 files, 988 KB total, largest 88 KB), written by `e2e/motion-screenshots.spec.ts` (`F1_SHOTS=1`) and converted with sharp; the PNGs were deleted.

- Planning stages: `desktop-planning-{0,1,2}.webp`, `mobile-planning-{0,1,2}.webp`
- Floor transition (lift scene): `desktop-lift-{0..3}.webp`, `mobile-lift-{0..3}.webp`
- Celebration (Done): `desktop-done.webp`, `mobile-done.webp`

Not captured as frames: screen change (a 180 ms fade), checkpoint pulse and hop, and the reduced-motion statics. Those are covered by the e2e assertions and unit tests only.

## Roadmap
F-01 stays unticked: the owner has not decided the Bix companion options C and D (on hold), and the not-built list above remains open.
