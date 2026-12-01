# Implementation Plan: S4a AI Provider Adapter and Scripted Fallback

## Overview

Roadmap: I-06. Mode: Initial. Requirements: `requirements.md`. Design: `design.md`. Fixture-first: I-03 is not built, so schemas are verified against test taxonomy fixtures and the real-taxonomy check waits for S1.

Rules for every task:

- Run verification on Node 24 only (`node --version` first; `source ~/.nvm/nvm.sh && nvm use 24`).
- No live model call, no real key, no network AI call, ever. Tests use the scripted provider or a fake `fetch`. `.env.example` keeps blank values.
- No new dependency. Do not edit `netlify.toml`, `design/`, `raw_references/`, `.kiro/steering/`, `.kiro/skills/`, `.kiro/hooks/`. Never commit private reference folders.
- No `any`, no unexplained non-null assertion, named exports. `src/domain` must not import `src/server`.
- Work only on branch `feature/s4a-ai-adapter`. No push, no deploy. Commit after each group.

## Tasks

- [x] 1. Types, env, taxonomy fixtures and schemas
  - [x] 1.1 Create `src/server/ai/types.ts`, `env.ts`, `taxonomy.ts`, `sanitise.ts`, `log.ts` and tests (fail closed to scripted, allow-listed log fields, control character stripping, no key in logs).
    - _Requirements: 1.1, 2.3, 5.2, 7.2, 7.4_
  - [x] 1.2 Create `data/fixtures/valid/taxonomy-mini.json` and `taxonomy-alt.json`; create `schemas.ts` with the extraction and location builders and the JSON-schema form; tests including unknown category, attribute key and value, and ID outside the candidate set.
    - _Requirements: 4.1 to 4.3, 5.1_
  - [x] 1.3 Run `typecheck`, `lint`, `test`. Commit.

- [x] 2. Providers, retry and failover
  - [x] 2.1 Create `http.ts`, `retry.ts`, the Gemini, Gateway, local and scripted providers, scripted JSON answers, and tests with a fake `fetch` for success, 429, 500, timeout, malformed JSON and schema-invalid output.
    - _Requirements: 2.1, 2.2, 3.2, 9.1, 9.2_
  - [x] 2.2 Create `generate.ts` with the failover chain and `meta`; tests for order, Gateway skip, retry bounds, `fallbackUsed`, scripted last.
    - _Requirements: 1.1, 3.1 to 3.3_
  - [x] 2.3 Run `typecheck`, `lint`, `test`. Commit.

- [x] 3. Prompts, handlers, limits and wrappers
  - [x] 3.1 Create the three prompt templates with version constants, and recorded input and output fixtures.
    - _Requirements: 6.1, 6.2_
  - [x] 3.2 Create `budget.ts`, `rate-limit.ts`, `respond.ts` and handlers `extract.ts`, `location.ts`, `health.ts`; tests for body and text limits, bad payloads, rate limit, budget, two clarification rounds, injection text, abort.
    - _Requirements: 5.3, 7.1 to 7.3, 8.1_
  - [x] 3.3 Create `netlify/functions/*.mts` thin wrappers; add `netlify` to `tsconfig.node.json` `include`; confirm `typecheck` covers them.
    - _Requirements: 7.1_
  - [x] 3.4 Run `typecheck`, `lint`, `test`. Commit.

- [ ] 4. Property and boundary tests
  - [ ] 4.1 Add the `fast-check` property test (any generated taxonomy: accepted values are allowed values, `numRuns` at least 100), the test that `src/domain` does not import `src/server`, and the test that no test uses the real network.
    - _Requirements: 9.3_
  - [ ] 4.2 Check that key test groups fail if code is reverted (briefly break the enum check, the retry bound, the key redaction and the failover order; observe failure; restore). Record observations for the report.
    - _Requirements: 9_
  - [ ] 4.3 Run `typecheck`, `lint`, `test`. Commit.

- [ ] 5. Documentation
  - [ ] 5.1 Create `docs/api/ai-endpoints.md` (contracts, error codes, limits), `docs/architecture/ai.md`, `docs/decisions/0014-s4a-ai-adapter-choices.md` (design section 8 unverified items, rate-limit names and defaults, local model recommendation, no SDK).
    - _Requirements: 10.1_
  - [ ] 5.2 Update `.env.example` (blank values, drop the "proposal" wording, document defaults in comments), `docs/setup/getting-started.md` (running AI tests, local model instructions), `docs/kiro-setup-overview.txt` if it lists specs.
    - _Requirements: 10.1_

- [ ] 6. Update affected documentation
  - [ ] 6.1 Search `docs/` for stale statements about the AI layer, I-06, S4 or the env module ("Nothing reads these yet") and correct them. Record files touched.

- [ ] 7. Validate sprint and update roadmap
  - [ ] 7.1 Run on Node 24: `npm ci`, `npm run ci:build`, `npm run test:e2e`. All must exit 0.
  - [ ] 7.2 Write `docs/testing/s4a-verification.md` in the format of `docs/testing/s2-verification.md`: commands with exit codes, results per requirement, revert-check observations, and a section **Not yet done (waits for S1 / I-03)**: real `categories.json` schema test and scripted answers against the real catalogue. State plainly that I-06 is verified on fixtures only and no live provider was ever called.
  - [ ] 7.3 Update `docs/roadmap.md` for I-06 only: do not tick, status "In review: verified on fixtures only, real-taxonomy check waits for S1 (I-03)", add `Spec: s4a-ai-adapter` and the report path.
  - [ ] 7.4 Tick tasks here only for work that ran and passed. Commit.
