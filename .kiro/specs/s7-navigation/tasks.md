# S7 Tasks: Navigation
Roadmap: I-11. Mode: Initial. No push, no deploy, no live AI call. Node 24 only (`node --version` first).

- [ ] 1. Preparation
  - [ ] 1.1 Check Node 24; read `design/previews/09-navigate.html` states, S6 route-summary and location code, `src/domain/routing` API, MapView props, BixSprite poses.
- [ ] 2. Navigation domain and session
  - [ ] 2.1 `src/domain/navigation/` with unit tests (instruction vs arrival, skip, change next, facility insertion, relocate, pause/resume, restore validation, under 100 ms reroute).
  - [ ] 2.2 Session schema v5, store actions, restore validation; update all unit and e2e tests that seed v4.
- [ ] 3. Navigation screen
  - [ ] 3.1 Controller, instruction panel, steps list, floor transition, Bix poses; register `/navigate`; component tests.
  - [ ] 3.2 Map integration (markers, floor tabs, facility filters, phone panel, controls, fallback to steps list when WebGL unavailable).
  - [ ] 3.3 In-journey controls (overflow sheet): I'm somewhere else, skip, change next, add facility stop, pause, resume with location confirmation.
- [ ] 4. End-to-end and visual checks
  - [ ] 4.1 Playwright specs on 390 and 1280; console errors fail.
  - [ ] 4.2 Compare with preview at 390 and 1280; screenshots to `docs/testing/s7-screenshots/`; accessibility pass.
- [ ] 5. Update affected documentation
  - [ ] 5.1 `docs/decisions/0022-s7-navigation-choices.md`; correct docs calling Screen 9 a placeholder or session v4; `docs/api/` if touched.
- [ ] 6. Validate sprint and update roadmap
  - [ ] 6.1 `npm run ci:build` and `npm run test:e2e` on Node 24, exit 0.
  - [ ] 6.2 `mallwisp-validation` checks; write `docs/testing/s7-verification.md` with a "Not done" section.
  - [ ] 6.3 Update `docs/roadmap.md`: tick I-11 only if verified.
