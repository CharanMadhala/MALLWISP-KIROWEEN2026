# S9a Tasks: End-to-end testing and responsive pass
Roadmap: I-15. Mode: Initial. No push, no deploy, no live AI call. Node 24 only. I-16 is not part of this sprint.

- [x] 1. Preparation
  - [x] 1.1 Check Node 24; read roadmap, decisions up to 0023, existing e2e specs and support files.
- [x] 2. Review notes
  - [x] 2.1 Unit tests for the remove-stop guard and the tap-label cap (extract pure helpers).
  - [x] 2.2 Exit marks remaining stores skipped; fix stop N of M; tests.
- [x] 3. End-to-end
  - [x] 3.1 Add `@axe-core/playwright` (dev).
  - [x] 3.2 Full unseeded demo journey at 390 and 1280; error paths.
  - [x] 3.3 Axe pass per screen; keyboard-only; reduced motion; tap targets; focus rings. Fix real defects minimally with regression tests.
- [x] 4. Performance
  - [x] 4.1 Measure budgets; throttled proxy for LCP and frames; record results.
- [x] 5. Update affected documentation
  - [x] 5.1 Decision 0024; `docs/testing/s9a-verification.md` with "Owner checks left" and "Open items"; roadmap sprint table (S9a / S9b) and getting-started notes.
- [x] 6. Validate sprint and update roadmap
  - [x] 6.1 `npm run ci:build`, `npm run test:e2e`, `npm run validate:data`, `npm run check:sizes` on Node 24.
  - [x] 6.2 `mallwisp-validation` checks; tick I-15 only if every check doable here passed, owner checks listed; otherwise leave In review with the reason.
