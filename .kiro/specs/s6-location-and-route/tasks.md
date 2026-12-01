# S6 Tasks: Start Location, Route Summary, Planning Animation, Taxonomy Wiring
Roadmap: I-09, I-10, I-17a. Mode: Initial. No push by this work, no deploy, no live AI call. Node 24 only (`node --version` first). Tests use the scripted provider and fakes.

- [ ] 1. Preparation
  - [ ] 1.1 Check Node 24; read `design/previews/05-planning.html`, `07-start.html`, `08-route.html` and list their states; list `src/ui/` exports; read `src/features/discover/` and `src/features/navigation/map/` public surface.
- [x] 2. I-17a taxonomy wiring
  - [x] 2.1 Add `src/server/ai/taxonomy-source.ts`; wire `netlify/functions/extract.mts`, `location.mts` (and `health.mts` if it reports config); location handler `knownIds` check; tests with the real taxonomy and scripted provider; update `docs/api/`.
- [x] 3. Location domain
  - [x] 3.1 `src/domain/location/` (normalise, floor words, pillar, search, resolve, validateAiChoice, snapToNode) with unit tests incl. scenarios SC-PILLAR-01 and SC-AMBIG-01.
- [ ] 4. Route plan domain and session
  - [x] 4.1 `src/domain/route-plan/` with tests (demo scenario, preferences, manual order, remove, too many, unreachable, under 100 ms).
  - [x] 4.2 Session schema v4, store actions, truncation; update all unit and e2e tests that seed v3.
- [ ] 5. Screen 7
  - [ ] 5.1 Loader, state reducer, HTTP and fake services, views (input, candidates, confirm map, landmark list, map tap); register `/start`; tests.
- [ ] 6. Screens 5 and 8
  - [ ] 6.1 `usePlanner` and the planning view; register `/planning`; tests.
  - [ ] 6.2 Route summary controller and views, mini map; register `/route`; tests.
- [ ] 7. End-to-end and visual checks
  - [ ] 7.1 Playwright specs on mobile and desktop for the flows in design 10; console errors fail.
  - [ ] 7.2 Compare each screen and state with its preview at 390 and 1280 (screenshots to `docs/testing/s6-screenshots/`); fix differences; measure planning time and bundle size.
  - [ ] 7.3 Accessibility pass: keyboard path, radios, live regions, focus, contrast, reduced motion.
- [ ] 8. Update affected documentation
  - [ ] 8.1 `docs/decisions/0021-s6-location-and-route-choices.md`; correct docs that call Screens 5, 7, 8 placeholders or session version 3; `docs/api/`; split I-17 in `docs/roadmap.md`.
- [ ] 9. Validate sprint and update roadmap
  - [ ] 9.1 `npm run ci:build` and `npm run test:e2e` on Node 24, exit 0.
  - [ ] 9.2 `mallwisp-validation` checks (journey Welcome to `/route`, regressions, 390 and 1280, data integrity, no fabricated ids, AI boundary).
  - [ ] 9.3 Write `docs/testing/s6-verification.md` including a "Not done" section (I-17b live check, real phone, screen reader, other browsers).
  - [ ] 9.4 Update `docs/roadmap.md`: tick I-09, I-10, I-17a only if verified; keep I-17b and I-17 parent unticked; update stage status.
