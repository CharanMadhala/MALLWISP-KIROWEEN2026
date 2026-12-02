# F1 Tasks: Motion
Roadmap: F-01 (motion part). Mode: Final.

- [x] 1. Decision and tokens
  - [x] 1.1 Write `docs/decisions/0028-f1-motion-choices.md` (options, choices, Proposals list).
  - [x] 1.2 Motion duration and easing tokens in `src/ui/tokens.css` (press tokens untouched).
- [x] 2. Screen change
  - [x] 2.1 `ScreenTransition` in `RootLayout`; unit and e2e (input never blocked, reduced motion static).
- [x] 3. Planning scene
  - [x] 3.1 `stage-progress.ts` with tests; lazy `PlanningScene` (lane scroll, Bix glide, segments); Skip animation and See my route unchanged.
- [x] 4. Floor transition
  - [x] 4.1 Lazy `FloorTransition` (doors, Bix rise or descend, floor label) in Navigation; confirm never delayed.
- [x] 5. Checkpoint confirmed and map camera
  - [x] 5.1 `checkpoint-motion.ts`, marker pulse and Bix hop in the Three map, current step highlight in the panel (no per-segment route highlight; no SVG fallback renderer exists).
  - [x] 5.2 `camera-ease.ts` with tests; eased camera for floor change, reset and the zoom and rotate buttons (no auto-pan to the route; Three renderer only).
- [x] 6. Celebration
  - [x] 6.1 Lazy `Celebration` (sparkles plus Bix celebrating) on Done and small on purchase.
- [x] 7. Micro-interactions
  - [x] 7.1 Chosen, checked, badge-appear transitions using the press timings.
- [x] 8. Companion cues
  - [x] 8.1 Emit `purchased`, `floor-transition`, `turn`, `resumed`, `empty` from real screens; tests; document yield behaviour.
- [x] 9. e2e and screenshots
  - [x] 9.1 e2e for no-blocking and reduced motion at 390, 768, 1280; explicit-run screenshots into `docs/testing/f1-motion-screenshots/` (WebP, each under 800 KB, folder under 3 MB).
- [x] 10. Update affected documentation
  - [x] 10.1 `docs/testing/f1-motion-verification.md`, `docs/kiro-setup-overview.txt`, roadmap F-01 note, `check-sizes` output noted.
- [x] 11. Validate sprint and update roadmap
  - [x] 11.1 On Node 24: `ci:build`, `validate:data`, `build:gallery`, `check:sizes`, full `test:e2e`, axe specs; honest counts. An independent review was not run in this autonomous run. F-01 stays unticked.
