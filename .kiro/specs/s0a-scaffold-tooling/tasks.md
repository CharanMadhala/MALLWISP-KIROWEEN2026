# Implementation Plan: S0a Scaffold and Tooling

## Overview

Roadmap: I-02a. Mode: Initial. Requirements: `requirements.md`. Design: `design.md` (all decisions D1 to D12 approved).

The plan builds the scaffold in dependency order: Node gate, manifest and install, stubs, app and TypeScript, lint, unit test, Playwright, Netlify and environment files, the `ci:build` run, deliberate-failure checks, configuration checks, documentation, and the final validation. Every task is required; none is optional.

Rules for every task:

- Run every command on Node 24 only. If `node --version` reports another major, stop and tell the owner (Task 1). Never install Node automatically and never report results from another major as verification.
- Use only the versions and file contents in `design.md`. If `npm install` cannot resolve them, stop and ask the owner. Do not use `--legacy-peer-deps`, `overrides` or weaker lint or TypeScript settings to force a pass.
- Create no file or directory outside the design layout. No `LICENSE`, no `README.md`, no `.gitkeep`, no `netlify/functions`, no `data/`, no empty folders.
- Do not edit `design/`, `raw_references/`, `.kiro/steering/`, `.kiro/skills/` or `.kiro/hooks/`.
- No `git push`, no change to remotes or branches, no Netlify command, no deploy. Do not commit unless the owner asks.
- Report a command as passed only if it ran in this session and exited with status 0.
- If a step needs an item from the "Out of scope" list of `requirements.md`, stop and ask the owner.

## Tasks

- [x] 1. Node 24 gate
  - [x] 1.1 Confirm the Node major version before any other command
    - Run `node --version` as the first command of the sprint and record the output.
    - If the major version is not 24, stop. Tell the owner that Node 24 must be installed by the owner (this machine reported 22.16.0 before the owner's install). Do not install Node, do not use a version manager automatically, and do not run any further task.
    - _Requirements: 2.6, 12.6, 12.7_

- [x] 2. Runtime pin, manifest and install
  - [x] 2.1 Create `.nvmrc`, `.npmrc` and `package.json`
    - `.nvmrc` contains `24`. `.npmrc` contains `engine-strict=true`.
    - `package.json` follows `design.md` Components 2 exactly: `name` `mallwisp`, `private`, `version` `0.0.0`, `type` `module`, `engines.node` `>=24 <25`, the eleven scripts (`dev`, `build`, `preview`, `typecheck`, `lint`, `test`, `test:e2e`, `validate:data`, `generate:graph`, `bix:cutout`, `ci:build`), the two dependencies and the thirteen dev dependencies with the listed ranges (`typescript` `~6.0.3`, `eslint` `^10.16.0`, `@types/node` `^24.19.4`).
    - `ci:build` is `npm run typecheck && npm run lint && npm run test && npm run validate:data && npm run build`, and does not include `test:e2e`.
    - Add no React Router, Zustand, Zod, Three.js, React Three Fiber, `sharp`, background-removal library, `eslint-plugin-react` or DOM test library.
    - _Requirements: 2.1, 2.2, 2.4, 2.5, 5.7, 6.1, 6.2_
  - [x] 2.2 Install dependencies and create `package-lock.json`
    - Run `npm install` once to create the lockfile, then confirm it finished without `ERESOLVE` or engine errors.
    - Search `package-lock.json` for `@rolldown/binding-linux-x64-gnu` and `lightningcss-linux-x64-gnu`. If either is missing, delete `node_modules` and `package-lock.json`, run `npm install` again and re-check, because Netlify installs on Linux.
    - Run `npm ci` and confirm exit status 0.
    - Confirm `git check-ignore -q -- node_modules/` reports ignored and `package-lock.json` is not ignored.
    - _Requirements: 1.3, 2.2, 2.3, 8.1_

- [x] 3. Stub scripts
  - [x] 3.1 Create the three stub scripts and run them
    - Create `scripts/validate-data/index.mjs`, `scripts/generate-graph/index.mjs` and `scripts/bix-cutout/index.mjs` with the first-line comment and the single `console.log` text from `design.md` Components 8. No imports, no file writes, exit status 0.
    - Run `npm run validate:data`, `npm run --if-present validate:data`, `npm run generate:graph` and `npm run bix:cutout`. Confirm each exits 0 and prints its "not implemented yet" message naming I-03 or I-14, and that `git status --porcelain` lists no new file beyond the three stubs and earlier tasks' files.
    - _Requirements: 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 6.10_

- [x] 4. Application and TypeScript configuration
  - [x] 4.1 Create the TypeScript configuration files
    - Create `tsconfig.json` (solution style, references only), `tsconfig.app.json` and `tsconfig.node.json` with the contents in `design.md` Components 3 (strict, `noUncheckedIndexedAccess`, `erasableSyntaxOnly`, explicit `types`, `tsBuildInfoFile` under `node_modules/.tmp/`).
    - Use no path alias and no `baseUrl`.
    - _Requirements: 3.1, 4.1, 7.5, 7.6_
  - [x] 4.2 Create the Vite configuration, `index.html` and the placeholder app
    - Create `vite.config.ts` (React plugin, `build.assetsInlineLimit` set to 0), root `index.html` (`lang="en"`, charset, viewport meta, title `MallWisp`, `#root`, one module script, no inline script or style, no icon link), `src/main.tsx` (throws a plain `Error` if `#root` is missing, no non-null assertion, renders `<App />` in `StrictMode`) and `src/App.tsx` (`<main><h1>MallWisp</h1><p>Scaffold placeholder (roadmap I-02a).</p></main>`).
    - Import no CSS, font, image, router, token or anything from `design/`. Use relative imports only.
    - _Requirements: 3.2, 3.3, 3.5, 3.6, 3.7, 3.8, 8.8_
  - [x] 4.3 Run typecheck and build
    - Run `npm run typecheck` and `npm run build`. Fix any TypeScript 6 diagnostic in the code or tsconfig options, not by relaxing strictness.
    - Confirm `dist/index.html` exists and `npm run preview` can start and serve it (start it, request `/`, stop it; do not leave it running).
    - _Requirements: 3.2, 3.4, 4.1_

- [x] 5. ESLint
  - [x] 5.1 Create `eslint.config.js`
    - Use the flat config in `design.md` Components 5: `globalIgnores` for `dist`, `coverage`, `playwright-report`, `test-results`, `node_modules`, `.netlify`, `.vite`, `design`, `raw_references`; `js.configs.recommended`; `tseslint.configs.recommendedTypeChecked` with `projectService`; the two TypeScript rules; `reactHooks.configs.flat.recommended` for `src/**`; Node globals for scripts, e2e and config files; `disableTypeChecked` for `.js` and `.mjs` files.
    - If the project service cannot find a tsconfig through the solution-style root, switch to the `project` array fallback named in the design. Do not weaken rules.
    - _Requirements: 4.3, 4.4, 4.5_
  - [x] 5.2 Run lint
    - Run `npm run lint` (`eslint . --max-warnings 0`) and confirm exit status 0. Fix findings in the code.
    - Confirm ESLint reports no file under `design/` or `raw_references/`.
    - _Requirements: 4.3, 4.5_

- [x] 6. Unit test tooling
  - [x] 6.1 Create `vitest.config.ts` and `src/App.test.tsx`
    - `vitest.config.ts` merges `vite.config.ts`, uses the `node` environment, `include` `src/**/*.test.{ts,tsx}`, and `exclude` with `configDefaults.exclude` plus `e2e/**`, `design/**` and `raw_references/**`.
    - `src/App.test.tsx` calls `renderToStaticMarkup(<App />)` from `react-dom/server` and asserts the output contains an `h1` whose text includes "MallWisp". Install no DOM library. If `react-dom/server` does not resolve under Vitest, use the fallback in the design (test an exported pure constant) and say so in the report.
    - _Requirements: 3.5, 4.6, 4.8, 4.9_
  - [x] 6.2 Run unit tests, typecheck and lint
    - Run `npm test` and confirm Vitest runs once, collects only `src/App.test.tsx`, and exits 0.
    - Re-run `npm run typecheck` and `npm run lint` and confirm both exit 0 with the new files.
    - _Requirements: 4.1, 4.3, 4.6, 4.8, 4.9_

- [x] 7. End-to-end test tooling
  - [x] 7.1 Create `playwright.config.ts` and `e2e/smoke.spec.ts`
    - `playwright.config.ts` follows `design.md` Components 7: Chromium only, projects `mobile` (390 x 844, `isMobile`, `hasTouch`) and `desktop` (1280 x 800), `testDir` `e2e`, `outputDir` `test-results`, HTML report to `playwright-report`, `webServer` running `npm run build && npm run preview -- --host 127.0.0.1 --port 4173 --strictPort` with `reuseExistingServer: false`.
    - `e2e/smoke.spec.ts` attaches `console` and `pageerror` listeners before `page.goto('/')`, then asserts the title matches `MallWisp`, the level-1 heading is visible and contains "MallWisp", and the collected problems list is empty.
    - _Requirements: 5.1, 5.3, 5.5_
  - [x] 7.2 Install Chromium and run the smoke test
    - Run `npx playwright install chromium` once, then `npm run test:e2e`.
    - Confirm the output shows the smoke test passing in both the `mobile` and `desktop` projects, that Playwright started the server by itself, and that port 4173 is free afterwards.
    - Confirm `git status --porcelain` shows no `playwright-report/` or `test-results/` entry (both ignored).
    - Re-run `npm run typecheck` and `npm run lint` and confirm both exit 0.
    - _Requirements: 5.2, 5.5, 5.6_

- [x] 8. Netlify and environment files
  - [x] 8.1 Create `netlify.toml`
    - Use the content in `design.md` Components 9: build command `npm run ci:build`, publish `dist`, `NODE_VERSION` `"24"`, functions directory `netlify/functions`, the `/*` to `/index.html` 200 redirect, and the `/*` headers (CSP with no `unsafe-eval` and no inline allowance, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`).
    - Keep the comment that lists which later sprints may widen the CSP. Include no secret, token or site identifier.
    - Do not create `netlify/functions`. Run no Netlify command.
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.10_
  - [x] 8.2 Create `.env.example`
    - Use the content in `design.md` Components 10: `AI_PROVIDER`, `AI_MODEL`, `MALLWISP_GEMINI_API_KEY`, `LOCAL_AI_BASE_URL`, `AI_RATE_LIMIT_MAX_REQUESTS`, `AI_RATE_LIMIT_WINDOW_SECONDS`, all values blank.
    - Keep the comments: allowed `AI_PROVIDER` values `gemini | gateway | local | scripted`, no `VITE_` prefix for secrets, the Zod environment module arriving with I-06, the rate-limit names being a proposal to confirm in I-06, and the two Netlify-injected gateway variables listed as not to be set.
    - Confirm with `git check-ignore -q -- .env.example` that the file is not ignored (exit 1), and that `.env` and `.env.local` are ignored (exit 0).
    - _Requirements: 1.3, 1.4, 9.1, 9.2, 9.3, 9.4, 9.5_

- [x] 9. Quality gate run
  - [x] 9.1 Run `npm run ci:build`
    - Run `npm run ci:build` and confirm exit status 0 with typecheck, lint, test, the `validate:data` stub message and build running in that order.
    - Confirm `git status --porcelain` shows no unexpected file (no `LICENSE`, no `data/`, no `netlify/`).
    - _Requirements: 6.2, 6.3_

- [x] 10. Deliberate-failure checks
  - [x] 10.1 Typecheck failure stops the chain
    - Add one deliberate type error to `src/App.tsx` (for example assign a number to a string-typed constant). Run `npm run typecheck` and confirm a non-zero exit. Run `npm run ci:build` and confirm it exits non-zero and prints no lint, test, stub or build output after the typecheck failure.
    - Revert the edit and confirm `npm run typecheck` exits 0.
    - _Requirements: 4.2, 6.2_
  - [x] 10.2 Lint failure
    - Add one deliberate lint error to `src/App.tsx` (for example a non-null assertion, which the config sets to `error`). Run `npm run lint` and confirm a non-zero exit.
    - Revert the edit and confirm `npm run lint` exits 0.
    - _Requirements: 4.4_
  - [x] 10.3 Unit test failure
    - Change the assertion in `src/App.test.tsx` so it must fail. Run `npm test` and confirm a non-zero exit.
    - Revert the edit and confirm `npm test` exits 0.
    - _Requirements: 4.7_
  - [x] 10.4 End-to-end failure
    - Change the heading text assertion in `e2e/smoke.spec.ts` so it must fail. Run `npm run test:e2e` and confirm a non-zero exit, with the failure shown in both projects, and that the server is stopped afterwards.
    - Revert the edit and confirm `npm run test:e2e` exits 0.
    - _Requirements: 5.4_
  - [x] 10.5 Confirm every deliberate failure is reverted
    - Run `npm run ci:build` and `npm run test:e2e` once more and confirm both exit 0. Confirm `src/App.tsx`, `src/App.test.tsx` and `e2e/smoke.spec.ts` contain no deliberate failure.
    - Record in the working notes which four checks were run and their results, for the Verification_Report.
    - _Requirements: 4.2, 4.4, 4.7, 5.4, 12.5_

- [x] 11. Configuration checks
  - [x] 11.1 `design/` reference check
    - Search for `design/` in `src/`, `index.html`, `vite.config.ts`, `vitest.config.ts` and `playwright.config.ts` (PowerShell `Select-String` or `git grep`). List every match and classify it.
    - Allowed: an entry in an `exclude` or ignore array (expected: only `design/**` in `vitest.config.ts`). Failure: any import, link, `include`, `root`, `alias`, `testDir` or script reference. Fix any failure.
    - _Requirements: 3.8, 3.9, 4.9_
  - [x] 11.2 `.gitignore` check
    - Run `git check-ignore -q -- <path>` with a trailing slash for directories on `node_modules/`, `dist/`, `coverage/`, `playwright-report/`, `test-results/`, `.env` and `.env.local`, and read the exit code (0 means ignored). Run it on `.env.example` (expected exit 1, not ignored).
    - Confirm `git diff -- .gitignore` is empty. If a listed path is not ignored, append only the missing pattern without changing existing lines.
    - Confirm `git remote -v` and the branch list are unchanged from before the sprint.
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_
  - [x] 11.3 Build output and dependency checks
    - After `npm run build`, search `dist/index.html` for `<script` tags without `src`, `<style` tags and `style=` attributes. Expect none.
    - Read `package.json` and confirm none of React Router, Zustand, Zod, Three.js, React Three Fiber, `sharp`, a background-removal library, `eslint-plugin-react` or a DOM test library is present.
    - Confirm no `LICENSE`, `README.md`, `.gitkeep`, `data/` or `netlify/functions` exists, and that no directory created by S0a is empty.
    - _Requirements: 2.4, 2.5, 7.1, 7.2, 7.3, 8.8, 11.1_

- [x] 12. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 13. Setup documentation and decision record
  - [x] 13.1 Write `docs/setup/getting-started.md`
    - Follow the eight sections in `design.md` Components 11: prerequisites (Node 24, npm, `node --version`, `.npmrc` engine enforcement), install (`npm ci`, `npx playwright install chromium`), commands, script table with implemented or stub status and the replacing task (`validate:data` and `generate:graph` by I-03, `bix:cutout` by I-14), layout (`src/`, `e2e/`, `scripts/`, `design/` not part of the build), environment variables and the Zod module deferral to I-06, Netlify notes, and the dependency table.
    - State that I-03 must replace the `validate:data` stub because `ci:build` passes while the stub exists and the `validate-dataset-on-change` hook runs `npm run --if-present validate:data`.
    - State that header delivery is not verified locally by `vite preview` and is verified at I-16, that the missing `netlify/functions` build notice is expected until I-06, and that the rate-limit variable names are a proposal to confirm in I-06.
    - In the dependency table, list every package beyond the named set (`@types/node`, `globals`, `@eslint/js`, `eslint-plugin-react-hooks`, `@types/react`, `@types/react-dom`, `typescript-eslint`) with purpose and licence. Read each licence from the installed `node_modules/<package>/package.json`; do not assume it.
    - Contain no secret and no claim beyond what S0a implemented and verified. Do not create a `README.md`.
    - _Requirements: 2.7, 5.6, 6.11, 7.4, 8.9, 9.6, 10.1, 10.2, 10.3_
  - [x] 13.2 Write `docs/decisions/0010-split-i-02-into-sub-entries.md`
    - Follow `design.md` Components 14 and `documentation-governance.md` section 6, in the style of records 0007 and 0009: title `0010 - Split roadmap task I-02 into sub-entries I-02a, I-02b, I-02c`, date, status Accepted, approver (owner), context, options considered, decision, reasoning and trade-offs, consequences, files updated.
    - Read `docs/decisions/0009-design-lock.md` first and match its heading style.
    - _Requirements: 10.9_

- [x] 14. Update affected documentation
  - [x] 14.1 Update `docs/kiro-setup-overview.txt`
    - Replace the sentence "Planned, not yet created: app code and data/ (I-02 onward)." (around line 220) with a statement of what S0a created (scaffold, tooling, stub scripts, `netlify.toml`, `.env.example`, `docs/setup/`) and that `src/` product code and `data/` are still planned. Change nothing else in the file.
    - _Requirements: 10.6_
  - [x] 14.2 Check the remaining documents for consistency
    - Re-read `docs/roadmap.md`: confirm the sprint table lists S0a, S0b, S0c and a separate I-14 entry, and that I-02, I-02a, I-02b and I-02c are all still unticked. Do not tick anything now.
    - Re-read `docs/setup/getting-started.md` against the files that actually exist, and fix any statement that does not match the implementation.
    - Confirm `design.md` and `requirements.md` carry the D1 to D12 approval note and the Requirement 3.9 exclusion wording, and that `Roadmap:` in `requirements.md` lists only `I-02a`.
    - Confirm `docs/setup/` and `docs/decisions/0010-...` follow `documentation-governance.md`. Create no `docs/testing/` file yet.
    - _Requirements: 3.9, 10.3, 10.5, 10.7, 10.8_

- [x] 15. Validate sprint and update roadmap
  - [x] 15.1 Check the Node version first
    - Use the `mallwisp-validation` skill rules for this sprint. Run `node --version` before any other verification command and record the output. If the major is not 24, stop, record the version, do not mark the sprint verified and tell the owner.
    - _Requirements: 2.6, 12.6, 12.7_
  - [x] 15.2 Run the install, gate and end-to-end commands
    - On Node 24, run in order: `npm ci`, `npm run ci:build`, `npx playwright install chromium` (if the browser is not installed), `npm run test:e2e`. Record each command and its exit status.
    - _Requirements: 2.3, 5.2, 6.3, 12.1_
  - [x] 15.3 Run the stub scripts
    - Run `npm run --if-present validate:data`, `npm run generate:graph` and `npm run bix:cutout`. Confirm each exits 0 with its stub message and that `git status --porcelain` shows no file written by them.
    - _Requirements: 6.4, 6.5, 6.6, 6.8, 12.1_
  - [x] 15.4 Re-run the configuration checks
    - Re-run the checks of Task 11 in this session: `git check-ignore` set, the `design/` search with classification, the `dist/index.html` inline check, the forbidden-dependency check, the lockfile Linux entries, no `LICENSE` or empty directory, and no change under `design/`, `raw_references/`, `.kiro/steering/`, `.kiro/skills/` or `.kiro/hooks/` (`git status` and `git diff --stat` on those paths).
    - If the four deliberate-failure checks of Task 10 ran in an earlier session, repeat them now and revert each.
    - _Requirements: 1.3, 1.4, 1.5, 3.9, 8.8, 11.3, 12.2, 12.3_
  - [x] 15.5 Write the Verification_Report
    - Create `docs/testing/s0a-verification.md` with one table: command, Node version, exit status, notes. Include every command from 15.2 to 15.4, the `git check-ignore` results, the `design/` search result, the four deliberate-failure checks, and the Playwright projects that ran.
    - State a test as passed only if it ran in this session and exited 0. List any command that failed or did not run, and mark the sprint incomplete in that case. Claim verification only for commands run on Node 24.
    - Add a short "Known limitations" list: headers not verified locally (I-16), the expected missing-functions-directory notice, the stubs validating nothing, and the unverified Netlify hosted build.
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.7_
  - [x] 15.6 Update the roadmap for I-02a only
    - Only if every item in 15.1 to 15.5 passed on Node 24: the `update-task-checkbox` hook acts on the `Roadmap: I-02a` header. In `docs/roadmap.md`, tick I-02a, set its status to Verified and add the spec folder `s0a-scaffold-tooling`. If the hook does not make that edit, make exactly that edit by hand.
    - Do NOT tick the parent I-02, I-02b or I-02c, and do not change their status. Keep the ID I-02 unchanged. Preserve all other text and order.
    - If anything failed or did not run, change nothing in the roadmap and report why.
    - Report the results, the files created and any open owner decisions. Do not push, deploy or commit.
    - _Requirements: 10.4, 10.7, 10.8, 12.4_

## Notes

- Every task is required. There are no optional tasks in this sprint.
- Requirement 1 (ignore list) is checked in Tasks 2.2, 8.2, 11.2 and 15.4; the expected outcome is no `.gitignore` edit.
- Property-based testing does not apply (see the design's Testing Strategy), so there are no property test tasks.
- Task 10 deliberately breaks code to prove the gates can fail. Each break is reverted in the same sub-task and re-confirmed in 10.5.
- Tasks 1 and 15.1 both check the Node major. Task 1 protects the whole implementation; 15.1 protects the verification claim.
- Task 15.6 ticks I-02a only. The parent I-02 is ticked by hand later, only after I-02a, I-02b and I-02c are all ticked.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["2.2", "3.1"] },
    { "id": 3, "tasks": ["4.1"] },
    { "id": 4, "tasks": ["4.2"] },
    { "id": 5, "tasks": ["4.3"] },
    { "id": 6, "tasks": ["5.1"] },
    { "id": 7, "tasks": ["5.2"] },
    { "id": 8, "tasks": ["6.1"] },
    { "id": 9, "tasks": ["6.2"] },
    { "id": 10, "tasks": ["7.1"] },
    { "id": 11, "tasks": ["7.2"] },
    { "id": 12, "tasks": ["8.1", "8.2"] },
    { "id": 13, "tasks": ["9.1"] },
    { "id": 14, "tasks": ["10.1"] },
    { "id": 15, "tasks": ["10.2"] },
    { "id": 16, "tasks": ["10.3"] },
    { "id": 17, "tasks": ["10.4"] },
    { "id": 18, "tasks": ["10.5"] },
    { "id": 19, "tasks": ["11.1", "11.2", "11.3"] },
    { "id": 20, "tasks": ["13.1", "13.2"] },
    { "id": 21, "tasks": ["14.1", "14.2"] },
    { "id": 22, "tasks": ["15.1"] },
    { "id": 23, "tasks": ["15.2"] },
    { "id": 24, "tasks": ["15.3"] },
    { "id": 25, "tasks": ["15.4"] },
    { "id": 26, "tasks": ["15.5"] },
    { "id": 27, "tasks": ["15.6"] }
  ]
}
```
