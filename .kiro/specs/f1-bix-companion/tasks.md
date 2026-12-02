# F1 Tasks: Bix companion
Roadmap: F-01 (part). Mode: Final.

- [x] 1. Steering and decision
  - [x] 1.1 Update `.kiro/steering/bix.md` (site-wide companion, JS-driven motion where it enhances the look, Hide Bix, hard rules kept, options C and D on hold) and the one-line pointer in `design-system-screens.md` section 7.
  - [x] 1.2 Write decision `docs/decisions/0026-f1-bix-companion-choices.md` (options A to D, what was built, what was not).
- [x] 2. Pure logic with tests
  - [x] 2.1 `companion-state.ts` and tests (every state, all 8 poses and 3 expressions reachable, night rule from the manifest, lines of ten words or fewer).
  - [x] 2.2 `free-space.ts`, `surface.ts`, `idle-scheduler.ts`, `bix-preference.ts` and tests.
- [x] 3. Companion in the app
  - [x] 3.1 `BixCompanion`, expressions, `useBixCue`, cues in route summary, location and discover.
  - [x] 3.2 Yield rule (`data-bix-sprite`), Hide Bix switch in Footer and navigation More actions, `BixSprite` hidden handling, `RootLayout` wiring.
  - [x] 3.3 Component tests (Footer, BixSprite hidden, companion render, yield).
- [x] 4. Option B preview
  - [x] 4.1 `bix-companion.html`, demo page with A and B side by side, pose and state switcher, surface switch, C and D "on hold" cards; `vite.config.ts` gallery input.
  - [x] 4.2 Lazy `Bix25D`; `check-sizes.mjs` prints its chunk size; confirm production has no Three.js.
- [x] 5. e2e
  - [x] 5.1 `e2e/bix-companion.spec.ts`: no overlap with controls on every screen, pointer-events none, no duplicate Bix, Hide Bix works and persists (reload and Start over), reduced motion static.
  - [x] 5.2 Explicit-run `e2e/bix-companion-screenshots.spec.ts` (`F1_SHOTS=1`) writing `docs/testing/f1-screenshots/`: option A on several screens and states, hidden, mobile. (Demo page shots with A and B added.)
- [x] 6. Update affected documentation
  - [x] 6.1 `docs/testing/f1-bix-verification.md`, `docs/setup` or README mentions if affected, `docs/kiro-setup-overview.txt`, roadmap F-01 status note (unticked).
- [ ] 7. Validate sprint and update roadmap
  - [ ] 7.1 On Node 24: `npm run ci:build`, `npm run validate:data`, `npm run check:sizes`, `npm run test:e2e` (mobile, desktop, tablet), axe spec; independent review (not done yet); honest counts. Checks ran, see docs/testing/f1-bix-verification.md.
  - [x] 7.2 Roadmap: F-01 stays `[ ]`; add "Bix companion A built, B preview, C and D on hold" to its status.
