# Implementation Plan: S2 Multi-floor Routing Engine

## Overview

Roadmap: I-04. Mode: Initial. Requirements: `requirements.md`. Design: `design.md`. Approved by the owner together with the sprint plan `docs/plans/2026-12-03-sprint-plan-i04-i05-i06.md`. Fixture-first: I-03 (S1) is not built, so everything is verified on fixtures and the real-data checks are listed as not yet done.

Rules for every task:

- Run every verification command on Node 24 only (`node --version` first; `source ~/.nvm/nvm.sh && nvm use 24` if needed). Never report results from another major as verification.
- Pure domain code: no React, DOM, Netlify, file-system, network or AI import in `src/domain`. Relative imports only. Named exports. No `any`, no unexplained non-null assertion.
- No new dependency (`fast-check` is already installed). Do not edit `netlify.toml`, `design/`, `raw_references/`, `.kiro/steering/`, `.kiro/skills/` or `.kiro/hooks/`. Never commit private reference folders.
- Work only on branch `feature/s2-routing-engine`. No `git push`, no deploy. Commit after each group with a conventional message.
- Report a command as passed only if it ran in this session and exited 0.
- Tick a checkbox only after its verification ran.
- If a step needs something outside the requirements, stop and report.

## Tasks

- [x] 1. Node 24 gate and baseline
  - [x] 1.1 Run `node --version` first and record it. If the major is not 24, stop.
  - [x] 1.2 Run `npm ci` and `npm run ci:build`. Both must exit 0 before any change. Confirm the branch is `feature/s2-routing-engine`.

- [x] 2. Types, config, graph builder and fixtures
  - [x] 2.1 Create `src/domain/routing/types.ts` and `config.ts` as in design sections 3 and 4.
    - _Requirements: 1.1, 1.2, 2.1_
  - [x] 2.2 Create `build-graph.ts` and `build-graph.test.ts`. Create `data/fixtures/valid/routing-mini.graph.json` (three floors LGF, UGF, FF; a corridor loop per floor with a junction of degree 3; one lift pair, one escalator up and down pair, one stair pair; a fire stair node with no edges; stores and a washroom on each of two floors, a cafe) and the invalid fixtures from design section 2. Add `src/domain/routing/test-support/` fixture loader.
    - _Requirements: 1.1 to 1.3, 8.3_
  - [x] 2.3 Run `npm run typecheck`, `npm run lint`, `npm run test`. Commit.

- [x] 3. Shortest path
  - [x] 3.1 Create `shortest-path.ts` (heap, state-based Dijkstra with the lift-ride flag, path reconstruction, tie rule) and `shortest-path.test.ts`: walking cost arithmetic; each preference; forbidden type; lift over one and two floors (one wait); escalator not usable backwards; fire node never on a path; unreachable result; determinism of equal-cost ties; start equals target; single-node graph.
    - _Requirements: 2.1 to 2.5, 8.1_
  - [x] 3.2 Run `typecheck`, `lint`, `test`. Commit.

- [x] 4. Stop ordering
  - [x] 4.1 Create `stop-order.ts` and `stop-order.test.ts`: Held-Karp with lexicographic tie rule; compare with a brute-force reference for 1 to 7 stops on the fixture graph and on generated grids; infinite entries; more than 8 stops is handled by the caller.
    - _Requirements: 3.1, 8.1_
  - [x] 4.2 Run `typecheck`, `lint`, `test`. Commit.

- [x] 5. Planning, facility insertion and rerouting
  - [x] 5.1 Create `plan-route.ts` (`planRoute`, `rerouteFrom`, `insertFacilityStop`) and `plan-route.test.ts`: all error types, manual order, partial route, duplicate stops, two stops on one node, zero stops, start equals a stop, unreachable stop, disconnected fixture, facility choice among several instances, facility position, reroute with and without manual order, unknown start.
    - _Requirements: 2.3, 3.1 to 3.4, 4.1, 6.1, 6.2_
  - [x] 5.2 Run `typecheck`, `lint`, `test`. Commit.

- [x] 6. Checkpoints, instructions and display
  - [x] 6.1 Create `checkpoints.ts`, `instructions.ts`, `format.ts` and their tests: 30 degree turn kept, 29 degree turn dropped, 15 m spacing (a turn at 10 m dropped, at 15 m kept), junction with and without `corridorId`, connector entry and exit with floor confirmation, destination always kept, instruction merge, left and right templates from the cross product (both signs and the zero case), landmark radius (inside and outside 10 m), fallback phrases, rounding to 10 m and minutes rounded up, instruction and checkpoint are separate types.
    - _Requirements: 5.1 to 5.5, 8.1_
  - [x] 6.2 Wire checkpoints and instructions into `planRoute` legs. Create `index.ts`.
    - _Requirements: 5.1 to 5.5_
  - [x] 6.3 Run `typecheck`, `lint`, `test`. Commit.

- [x] 7. Property tests and benchmark
  - [x] 7.1 Create `routing.property.test.ts` with the properties in design section 12 (`numRuns` at least 100 each).
    - _Requirements: 8.2_
  - [x] 7.2 Create `routing.benchmark.test.ts` and the generated benchmark graph builder as in design section 11. Record median, maximum, runs, Node version and CPU model from the output.
    - _Requirements: 7.1_
  - [x] 7.3 Check that each new test group would fail if its code were reverted (briefly break the lift flag, the 15 m rule, the cross-product sign and the fire-node check, observe failure, restore). Record the observations for the report.
    - _Requirements: 8_
  - [x] 7.4 Run `typecheck`, `lint`, `test`. Commit.

- [ ] 8. Documentation
  - [ ] 8.1 Create `docs/architecture/routing.md` (algorithms, cost table, data shape, tie rules, limits) and `docs/decisions/0013-s2-routing-engine-choices.md` (design section 13; status Accepted by the owner's approval of the sprint plan).
    - _Requirements: 9.1_
  - [ ] 8.2 Update affected documentation: `docs/setup/getting-started.md` (how to run the routing tests and benchmark), `docs/kiro-setup-overview.txt` if it lists spec or domain folders, and any link list that names S2. Do not edit steering files.
    - _Requirements: 9.1_

- [ ] 9. Update affected documentation
  - [ ] 9.1 Search `docs/` and `README`-style files for statements about the routing engine, I-04 or `src/domain` that are now stale, and correct them. Record the files touched.

- [ ] 10. Validate sprint and update roadmap
  - [ ] 10.1 Run on Node 24: `npm ci`, `npm run ci:build`, `npm run test:e2e`. All must exit 0.
  - [ ] 10.2 Write `docs/testing/s2-verification.md` in the format of `docs/testing/s0c-verification.md`: commands with exit codes, results per requirement, benchmark numbers and machine, revert-check observations, and a section **Not yet done (waits for S1 / I-03)**: tests on the real `graph.json`, the benchmark on the real graph, demo journey routes, generator output shape check. State plainly that I-04 is verified on fixtures only.
  - [ ] 10.3 Update `docs/roadmap.md` for I-04 only. Do **not** tick the checkbox and do **not** write Verified. Set status to "In review: verified on fixtures only, real-data check waits for S1 (I-03)", add `Spec: s2-routing-engine` and the report path. This is a deliberate exception to the `update-task-checkbox` hook, because that hook only ticks fully verified work and I-04 depends on the unbuilt I-03.
  - [ ] 10.4 Tick tasks 1 to 10 here only for work that ran and passed. Commit.
