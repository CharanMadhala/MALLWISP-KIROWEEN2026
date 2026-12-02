# S8 Tasks: Store checklist and completion
Roadmap: I-12. Mode: Initial. No push, no deploy, no live AI call. Node 24 only (`node --version` first).

- [x] 1. Preparation
  - [x] 1.1 Check Node 24; read roadmap, decisions 0001 to 0022, product.md Screens 11 and 12, the S7 spec, `design/previews/11-store.html` and `12-done.html`.
- [x] 2. Domain and session
  - [x] 2.1 Checklist state, walking totals and `guideToExit` in `src/domain/navigation` with unit tests.
  - [x] 2.2 Session schema 6 with validated restore; update every unit and e2e spec that seeds localStorage.
- [x] 3. Screens
  - [x] 3.1 Screen 11 at `/store/:storeId` (controller, view, tests); arrival redirect from navigation.
  - [x] 3.2 Screen 12 at `/done` (controller, view, tests); Guide me to an exit; exit card on navigation.
  - [x] 3.3 Register routes, remove the retired placeholders.
- [x] 4. End-to-end and visual checks
  - [x] 4.1 Playwright specs on 390 and 1280; console errors fail.
  - [x] 4.2 Compare with the previews at 390 and 1280; screenshots to `docs/testing/s8-screenshots/`.
- [x] 5. Update affected documentation
  - [x] 5.1 `docs/decisions/0023-s8-checklist-completion-choices.md`; `docs/setup/getting-started.md` (session 6, screens built, missing "and" fixed).
- [x] 6. Validate sprint and update roadmap
  - [x] 6.1 `npm run ci:build`, `npm run test:e2e` and `npm run validate:data` on Node 24, exit 0.
  - [x] 6.2 `mallwisp-validation` checks; write `docs/testing/s8-verification.md` with a "Not done" section.
  - [x] 6.3 Update `docs/roadmap.md`: tick I-12 only if verified.
