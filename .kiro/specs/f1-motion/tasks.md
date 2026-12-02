# F1 Tasks: Motion
Roadmap: F-01 (motion part). Mode: Final.

- [ ] 1. Decision and tokens
  - [ ] 1.1 Write `docs/decisions/0028-f1-motion-choices.md` (options, choices, Proposals list).
  - [ ] 1.2 Motion duration and easing tokens in `src/ui/tokens.css` (press tokens untouched).
- [ ] 2. Screen change
  - [ ] 2.1 `ScreenTransition` in `RootLayout`; unit and e2e (input never blocked, reduced motion static).
- [ ] 3. Planning scene
  - [ ] 3.1 `stage-progress.ts` with tests; lazy `PlanningScene` (lane scroll, Bix glide, segments); Skip animation and See my route unchanged.
- [ ] 4. Floor transition
  - [ ] 4.1 Lazy `FloorTransition` (doors, Bix rise or descend, floor label) in Navigation; confirm never delayed.
- [ ] 5. Checkpoint confirmed and map camera
  - [ ] 5.1 `checkpoint-motion.ts`, marker pulse, Bix hop, segment highlight, both renderers.
  - [ ] 5.2 `camera-ease.ts` with tests; eased pan and zoom to floor or route.
- [ ] 6. Celebration
  - [ ] 6.1 Lazy `Celebration` (sparkles plus Bix celebrating) on Done and small on purchase.
- [ ] 7. Micro-interactions
  - [ ] 7.1 Chosen, checked, badge-appear transitions using the press timings.
- [ ] 8. Companion cues
  - [ ] 8.1 Emit `purchased`, `floor-transition`, `turn`, `resumed`, `empty` from real screens; tests; document yield behaviour.
- [ ] 9. e2e and screenshots
  - [ ] 9.1 e2e for no-blocking and reduced motion at 390, 768, 1280; explicit-run screenshots into `docs/testing/f1-motion-screenshots/` (WebP, each under 800 KB, folder under 3 MB).
- [ ] 10. Update affected documentation
  - [ ] 10.1 `docs/testing/f1-motion-verification.md`, `docs/kiro-setup-overview.txt`, roadmap F-01 note, `check-sizes` output noted.
- [ ] 11. Validate sprint and update roadmap
  - [ ] 11.1 On Node 24: `ci:build`, `validate:data`, `build:gallery`, `check:sizes`, full `test:e2e`, axe specs; independent review; honest counts. F-01 stays unticked.
