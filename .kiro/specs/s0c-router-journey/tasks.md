# Implementation Plan: S0c Router, Journey State Machine, Persistence, Start Over

## Overview

Roadmap: I-02c. Mode: Initial. Requirements: `requirements.md`. Design: `design.md`. Approved by the owner together with the sprint plan `docs/plans/2026-12-03-sprint-plan-i04-i05-i06.md`.

Rules for every task:

- Run every verification command on Node 24 only (`node --version` first; use nvm if the default is not 24). Never report results from another major as verification.
- Use relative imports only. Name files by `engineering-practices.md` section 5. Named exports, one component per file, CSS Modules for components.
- No `any`, no unexplained non-null assertion, no `dangerouslySetInnerHTML`, no new colour or spacing value, no import from `design/`.
- Allowed new dependencies: `react-router`, `zustand`, `zod` only. Do not edit `netlify.toml`, `design/`, `raw_references/`, `.kiro/steering/`, `.kiro/skills/` or `.kiro/hooks/`.
- Work only on branch `feature/s0c-router-journey`. No `git push`, no deploy. Commit after each group of tasks with a conventional message.
- Report a command as passed only if it ran in this session and exited 0.
- If a step needs something from "Out of scope" in `requirements.md`, stop and report.

## Tasks

- [x] 1. Node 24 gate and baseline
  - [x] 1.1 Run `node --version` first and record it. If the major is not 24, stop.
    - _Requirements: 1.1_
  - [x] 1.2 Run `npm ci`, `npm run ci:build` and `npm run test:e2e` (install Chromium with `npx playwright install chromium` if missing). All must exit 0 before any change. Confirm the branch is `feature/s0c-router-journey`.
    - _Requirements: 1.1, 14.4_

- [x] 2. Dependencies
  - [x] 2.1 `npm install react-router zustand zod`. Record installed versions and licences. Confirm `package-lock.json` changed only for these and their dependencies, and `npm ci` still passes.
    - _Requirements: 1.2, 1.3_

- [x] 3. Pure logic in `src/app/`
  - [x] 3.1 Create `journey.ts` and `journey.test.ts` (examples and three fast-check properties).
    - _Requirements: 3.1 to 3.5_
  - [x] 3.2 Create `route-table.ts` and `route-table.test.ts` (every path in Requirement 2.1 present, order, header step and variant per `screen-inventory.md`, `routeForStep`, `stepHref` mapping).
    - _Requirements: 2.1, 2.2_
  - [x] 3.3 Create `session-schema.ts` and `session-schema.test.ts` (accept valid; reject wrong version, extra keys, wrong types, bad store id, out-of-order set).
    - _Requirements: 5.3_
  - [x] 3.4 Create `session-persistence.ts` and `session-persistence.test.ts` with a fake storage (round trip, empty, discarded for invalid JSON, discarded for schema failure, throwing `getItem`, `setItem`, `removeItem`; key removed on discard).
    - _Requirements: 5.2 to 5.7_
  - [x] 3.5 Create `session-store.ts` and `session-store.test.ts` (restore at creation, actions, writes after change, `restoreNotice` not persisted, `reset`).
    - _Requirements: 5.1, 5.4_
  - [x] 3.6 Run `npm run typecheck`, `npm run lint`, `npm run test`. Commit.

- [x] 4. ConfirmDialog
  - [x] 4.1 Create `src/ui/ConfirmDialog/` (component, CSS Module, `ConfirmDialog.test.tsx` markup test) following the design and the `mwConfirm` preview rules. Export from the same pattern as other `src/ui` components.
    - _Requirements: 7.1, 7.2, 7.4_
  - [x] 4.2 Add a ConfirmDialog section with a trigger button to `src/gallery/`. Run gallery e2e if present.
    - _Requirements: 7.3_
  - [x] 4.3 Run `typecheck`, `lint`, `test`. Commit.

- [x] 5. Router, guards and layout
  - [x] 5.1 Create `guards.ts` and `guards.test.ts`, placeholders in `src/app/placeholders/`, `router.tsx`, `RootLayout.tsx`, `useLeaveNavigationPrompt.ts`. Replace the body of `src/App.tsx` with `RouterProvider`. Update `src/App.test.tsx` as in the design.
    - _Requirements: 2, 4, 6, 8, 9, 10, 11_
  - [x] 5.2 Implement title, focus on `h1`, Header `stepHref`, client-side anchor interception, restore Notice, Start over dialog and pause dialog as in the design.
    - _Requirements: 6, 8, 9, 11_
  - [x] 5.3 Run `typecheck`, `lint`, `test`, `npm run build`. Commit.

- [x] 6. End-to-end tests
  - [x] 6.1 Create `e2e/journey.spec.ts` covering every case in Requirement 13.2. Update `e2e/smoke.spec.ts` and shell tests only where needed. Run `npm run test:e2e` (both projects).
    - _Requirements: 12, 13.2, 13.3_
  - [x] 6.2 Check each new test would fail if its code were reverted (briefly break the guard, the schema check and the dialog confirm, observe failure, restore). Record the three observations for the report.
    - _Requirements: 13.3_
  - [x] 6.3 Commit.

- [ ] 7. Design fidelity and bundle check
  - [ ] 7.1 Compare Start over dialog and pause dialog with the `mwConfirm` preview at 390px and 1280px (screenshots in a temporary folder, not committed). Confirm no horizontal scroll, 44px targets, no console or CSP errors. Record the size of `dist/` JS and CSS against the S0b budget in `docs/testing/s0b-verification.md`.
    - _Requirements: 12.1 to 12.3_

- [ ] 8. Update affected documentation
  - [ ] 8.1 Write `docs/decisions/0012-s0c-router-journey-choices.md` in the format of decision 0011 (Context, Options, Decision, Reasoning, Consequences, Status Accepted (owner), approved with the sprint plan).
  - [ ] 8.2 Update `docs/setup/getting-started.md` (`src/app/` layout, dependency table with versions and licences, how to add a route and a placeholder replacement) and `docs/kiro-setup-overview.txt`. Remove statements that routing, state and the Start over dialog are not created.
    - _Requirements: 14.1, 14.2_

- [ ] 9. Validate sprint and update roadmap
  - [ ] 9.1 Run `node --version` first. If not 24, stop and update nothing. Then run, in order, `npm ci`, `npm run ci:build`, `npm run test:e2e`. Record command, Node version, exit status.
    - _Requirements: 14.4_
  - [ ] 9.2 Write `docs/testing/s0c-verification.md` (command table; results per requirement group; the three revert observations; bundle size; D3 reported as closed with the e2e that shows the link; Not verified list including Netlify redirect delivery (I-16)). If anything failed, say so and mark the sprint incomplete.
    - _Requirements: 14.3_
  - [ ] 9.3 Only if 9.1 and 9.2 passed on Node 24: in `docs/roadmap.md` tick I-02c, set status Verified, add spec folder `s0c-router-journey` and the link to the report; update the Stage 3 row text. Do not tick I-02. Keep all IDs.
    - _Requirements: 14.5_
  - [ ] 9.4 Manual reminder (not automated): the parent I-02 is ticked by hand only if I-02a, I-02b and I-02c are all ticked. This sprint does not tick I-02. State in the report whether all three sub-entries are now ticked so the owner can tick the parent.
    - _Requirements: 14.5_

## Notes

- Every task is required. Property-based testing applies to the Journey_Machine only.
- Placeholders are replaced by feature sprints; they are not product UI.
