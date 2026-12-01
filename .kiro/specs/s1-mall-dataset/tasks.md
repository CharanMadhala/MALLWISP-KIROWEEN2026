# Implementation Plan: S1 Mall Dataset Foundation

## Overview

Roadmap: I-03. Mode: Initial. Requirements: `requirements.md`. Design: `design.md`. The roster, taxonomy and catalogue are PROPOSED and wait for owner approval; I-03 is not ticked.

Rules for every task:

- Run every verification command on Node 24 only (`node --version` first; `source ~/.nvm/nvm.sh && nvm use 24`).
- Work only on branch `feature/s1-mall-dataset`. No `git push`, no deploy, never commit to `main`.
- No new dependency. Do not edit `.kiro/steering`, `.kiro/skills`, `.kiro/hooks` or `design/`.
- Never name the reference mall in a committed file. Real brand names are plain text only.
- Generated files are never edited by hand: change the layout or stores, then run `npm run generate:graph`.
- Run `npm run validate:data` explicitly and report the result.
- No em dashes in written content.

## Tasks

- [x] 1. Node 24 gate and baseline
  - [x] 1.1 Run `node --version` (major 24) and confirm the branch is `feature/s1-mall-dataset`.

- [x] 2. Schemas
  - [x] 2.1 Create `data/schemas/index.ts` and `scripts/lib/` helpers; add `npm run generate:schemas`; write the JSON schemas.
    - _Requirements: 1.1 to 1.3_

- [x] 3. Layouts and generator
  - [x] 3.1 Author `floors.json`, `mall.json` and the five layout files (via `scripts/author-data`).
    - _Requirements: 2.1 to 2.5_
  - [x] 3.2 Create `scripts/generate-graph/generate.ts` and its entry point; write `graph.json` and `landmarks.json`; run it twice and compare.
    - _Requirements: 3.1 to 3.4_

- [x] 4. Proposed roster, taxonomy, catalogue and scenarios
  - [x] 4.1 Write `stores.json`, `categories.json`, `products.json`, `scenarios.json` and `docs/data/s1-roster-proposal.md`, all marked awaiting owner approval.
    - _Requirements: 4.1 to 4.4, 5.1_

- [x] 5. Validator and fixtures
  - [x] 5.1 Replace the `validate:data` stub with the real validator (`scripts/validate-data/checks.ts`).
    - _Requirements: 6.1, 6.2_
  - [x] 5.2 Add valid and invalid fixtures and tests that break each rule.
    - _Requirements: 6.3_
  - [x] 5.3 Run `npm run validate:data` and record the result.

- [x] 6. Real-data verification of S2 and S4a
  - [x] 6.1 Add `src/domain/routing/real-data.test.ts` and `src/server/ai/real-taxonomy.test.ts`.
    - _Requirements: 7.1, 7.2_

- [x] 7. Documentation
  - [x] 7.1 Write decision 0015 and `docs/data/mall-dataset.md`.
    - _Requirements: 8.1_
  - [x] 7.2 Update affected documentation: `docs/setup/getting-started.md`, `docs/kiro-setup-overview.txt`, and the I-04 and I-06 notes in `docs/roadmap.md`.

- [x] 8. Update affected documentation
  - [x] 8.1 Search `docs/` for statements that the validator or generator is a stub, or that the dataset does not exist, and correct them.

- [ ] 9. Validate sprint and update roadmap (left open on purpose until the owner approves the roster; the update-task-checkbox hook must not tick I-03 before then)
  - [x] 9.1 Run on Node 24: `npm ci`, `npm run validate:data`, `npm run generate:graph` twice (identical files), `npm run ci:build`.
  - [x] 9.2 Write `docs/testing/s1-verification.md`.
  - [ ] 9.3 Update `docs/roadmap.md` for I-03 (status line written in this sprint). Do **not** tick the checkbox. Status: "In review: structure built and verified, roster and catalogue awaiting owner approval". The owner ticks it after approving the roster; the hook must not tick it before then.
