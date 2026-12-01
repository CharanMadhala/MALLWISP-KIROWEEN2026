# Implementation Plan: S3 3D Mall Map Proof of Concept

## Overview

Roadmap: I-05. Mode: Initial. Requirements: `requirements.md`. Design: `design.md`. Approved with the 2026-12-03 batch. Branch `feature/s3-map-poc` (stacked on `feature/s1-mall-dataset`). Result wording for I-05: verified on proposed data; real-phone check pending (owner).

Rules for every task:

- Node 24 only: run `source ~/.nvm/nvm.sh && nvm use 24` and check `node --version` starts with v24 before any command.
- Allowed new dependencies: `three`, `@react-three/fiber` (and `@types/three`). Nothing else. Do not edit `netlify.toml`, `design/`, `raw_references/`, `.kiro/steering/`, `.kiro/skills/`, `.kiro/hooks/`. Never commit private reference folders or images from them. Read them only with `git show origin/rawfile:<path>` into a temp file outside the repo.
- No Bix built from code. No imports from `design/` or `raw_references/`. Only `src/features/navigation/map/` may import Three.js.
- No `any`, named exports (default export only for the lazily loaded renderer module), strict types, CSS Modules.
- Commit after each group (conventional messages). No `git push`. No commit to `main`.
- Report a command as passed only if it ran and exited 0. Tick a box only after its verification ran.
- If a step needs something outside the requirements (CSP change, extra package, new colour), stop and report.

## Tasks

- [ ] 1. Node 24 gate and baseline
  - [ ] 1.1 `node --version`, `npm ci`, `npm run ci:build` all pass on the current branch before any change.

- [ ] 2. Dependencies, tokens and pure modules
  - [ ] 2.1 Install `three`, `@react-three/fiber`, `@types/three` (check peer deps against React 19.3; stop if conflicting). Record versions and licences for the docs.
  - [ ] 2.2 Add `map-*` and `cat-*` tokens to `src/ui/tokens.css` (design 8) and `map-colours.ts` plus `map-colours.test.ts`.
    - _Requirements: 5.1_
  - [ ] 2.3 Create `types.ts`, `map-data.ts`, `geometry.ts`, `floor-visibility.ts`, `route-lines.ts`, `labels.ts`, `capability.ts` and their unit tests (design 9), including a second small valid layout fixture in `data/fixtures/valid/` (it must pass `npm run validate:data` expectations: fixtures/valid is only loaded by tests; check the validator does not choke on it).
    - _Requirements: 2.1 to 2.3, 3.2, 4.1, 4.4, 7.3, 8.1, 9.1_
  - [ ] 2.4 `npm run typecheck`, `npm run lint`, `npm run test`. Commit.

- [ ] 3. Three renderer, MapView and dev page
  - [ ] 3.1 Build `three/` components, `MapView.tsx` (lazy), `FallbackNotice.tsx`, `FloorSideView.tsx` per design 3 to 5, and the frame label and accessible name and description.
    - _Requirements: 1.1, 1.2, 3.1 to 3.3, 4.1 to 4.5, 7.1 to 7.3_
  - [ ] 3.2 Add `map.html`, `dev/main.tsx`, `dev/MapDemo.tsx` (real data, demo route from `planRoute` over `graph.json` that crosses at least two floor changes, floor mode switch, route toggle, reset, fixture layout switch, `window.__mapPerf`), and add `map.html` to the `gallery` mode inputs in `vite.config.ts` (not the default build).
  - [ ] 3.3 Reduced motion: no easing, instant floor switch (`reducedMotion` prop from `matchMedia`).
  - [ ] 3.4 `npm run typecheck`, `lint`, `test`, `build`, `build:gallery`. Run the dev page manually via `npm run preview -- --outDir dist-gallery` and a Playwright screenshot to check it renders (not blank). Commit.

- [ ] 4. Boundary and size checks
  - [ ] 4.1 Add the boundary unit test (design 9) and a size script or test step that reports gzip size of the map chunk and of the production initial JS. Map chunk must be at most 600 KB gzip; initial JS at most 200 KB gzip and must not contain Three.js.
    - _Requirements: 1.2, 10.1_
  - [ ] 4.2 Commit.

- [ ] 5. End to end, screenshots and performance
  - [ ] 5.1 `e2e/map.spec.ts` (both projects) per design 9, including the WebGL-unavailable case and the CSP and console checks.
  - [ ] 5.2 `e2e/map-screenshots.spec.ts` (explicit run) writes screenshots to `docs/testing/s3-screenshots/` at 390x844 and 1280x800. View them yourself and fix obvious defects (blank canvas, labels unreadable, route hidden, floors overlapping).
  - [ ] 5.3 `e2e/map-perf.spec.ts` (explicit run): first frame, fps while panning at 1x, 4x and 6x CPU throttle, draw calls, triangles. Apply the simplification list from requirement 6.2 if below 30 fps at the stated proxy and say what was applied.
  - [ ] 5.4 `npm run test:e2e` passes (default set). Commit.

- [ ] 6. Update affected documentation
  - [ ] 6.1 `docs/architecture/map.md` (structure, interface, token contrast notes, how a second renderer plugs in), `docs/setup/getting-started.md` (dependencies, licences, `map.html` and commands), `docs/decisions/0016-s3-map-choices.md` (packages and versions, camera approach, SVG fallback decision with the measured result, CSP result, deviations), `docs/kiro-setup-overview.txt` only if it lists specs.
  - [ ] 6.2 Commit.

- [ ] 7. Validate sprint and update roadmap
  - [ ] 7.1 Run the `mallwisp-validation` checks for this sprint: `npm run ci:build`, `npm run validate:data`, `npm run test:e2e`, size check, WebGL-unavailable case. Write `docs/testing/s3-verification.md` with the environment, commands, exit codes, a result per requirement, measured numbers, the screenshot list, and an explicit statement that the real-phone frame-rate check is pending (owner step) and the data is proposed.
  - [ ] 7.2 Update the I-05 entry in `docs/roadmap.md`: leave unticked. Status: "In review: verified on proposed data (I-03 roster awaiting approval); real-phone frame-rate check pending (owner)". Add spec and report links and decision 0016. Tick the boxes in this file that were verified. Commit.
