# S0a Verification Report

Sprint S0a (`s0a-scaffold-tooling`), roadmap sub-entry **I-02a** only. Mode: Initial.

**Scope of this report.** This report covers I-02a only. I-02, I-02b and I-02c remain unticked in `docs/roadmap.md`. This report does not tick any roadmap box; task 15.6 handles I-02a.

**Environment.** Windows, PowerShell. Node **v24.22.3**, npm **11.19.1**. `node --version` was the first verification command of the validation task and reported major 24. Every result below was produced on this Node version. Only results that ran and exited as stated are recorded here. A result is called passed only when the command ran in the session and exited 0, or, for the deliberate-failure checks, exited non-zero as intended.

## 1. Install, gate and end-to-end (task 15.2)

| Command | Node | Exit | Notes |
|---|---|---|---|
| `node --version` | v24.22.3 | 0 | Major 24. npm 11.19.1 |
| `npm ci` | v24.22.3 | 0 | 180 packages installed, 0 vulnerabilities |
| `npm run ci:build` | v24.22.3 | 0 | Ran in order: typecheck (clean), lint (clean), Vitest 5.1.2 (1 file, 1 test passed), `validate:data` stub message, `vite build` 8.4.0 (15 modules; `dist/index.html` 0.31 kB; JS 219.24 kB, 68.59 kB gzip) |
| `npx playwright install chromium` | v24.22.3 | 0 | Chromium installed |
| `npm run test:e2e` | v24.22.3 | 0 | 2 passed: `mobile` project (390 x 844) and `desktop` project (1280 x 800). Playwright started and stopped its own server. No listener left on port 4173 afterwards |

## 2. Stub scripts (task 15.3)

| Command | Node | Exit | Notes |
|---|---|---|---|
| `npm run validate:data` | v24.22.3 | 0 | Printed the "not implemented yet" stub message (awaiting I-03) |
| `npm run --if-present validate:data` | v24.22.3 | 0 | Reached the same stub, as the `validate-dataset-on-change` hook needs |
| `npm run generate:graph` | v24.22.3 | 0 | Printed the "not implemented yet" stub message (awaiting I-03) |
| `npm run bix:cutout` | v24.22.3 | 0 | Printed the "not implemented yet" stub message (awaiting I-14) |

No files were written by the stubs: the output of `git status --ignored` was identical before and after running them.

## 3. Configuration checks (tasks 15.4 and 11.1 to 11.3)

| Check | Result | Notes |
|---|---|---|
| `design/` search in `src/`, `index.html`, `vite.config.ts`, `vitest.config.ts`, `playwright.config.ts` | One match | `design/**` entry in the `exclude` array at `vitest.config.ts:11`. Classified as allowed (exclusion entry, not a reference; decision D10). No import, link, `include`, `root`, `alias` or `testDir` points into `design/` |
| `design` in ESLint configuration | One entry | `eslint.config.js:16`, `'design'` in `globalIgnores`. An ignore entry, not a reference. `eslint.config.js` is outside the Requirement 3.9 file list |
| `git check-ignore -q` on `node_modules/`, `dist/`, `coverage/`, `playwright-report/`, `test-results/`, `.env`, `.env.local` | Each reported ignored | All seven paths are ignored |
| `git check-ignore -q` on `.env.example` | Reported not ignored | As required |
| `.gitignore` | Unchanged | No edit was needed |
| `dist/index.html` inline check | Clean | No inline `<script>`, no `<style>`, no `style=` attribute |
| Forbidden dependencies in `package.json` | None present | No React Router, Zustand, Zod, Three.js, React Three Fiber, `sharp`, background-removal library, `eslint-plugin-react` or DOM test library |
| Linux native lockfile entries | Present | `package-lock.json` contains the Linux x64 entries (`@rolldown/binding-linux-x64-gnu`, `lightningcss-linux-x64-gnu`) that Netlify's Linux install needs |
| `LICENSE`, `README.md`, `.gitkeep`, `data/`, `netlify/` | None exist | No empty directory created by S0a |
| Protected paths: `design/`, `raw_references/`, `.kiro/steering/`, `.kiro/skills/`, `.kiro/hooks/` | Unchanged | Checked with `git status` and `git diff --stat` on those paths |
| Remotes and branches | Unchanged | `origin` unchanged. `main` is ahead by 1 commit. Nothing was pushed |

## 4. Deliberate-failure checks (task 10)

These confirm that each gate can fail. Each change was reverted afterwards.

| Check | Change made | Result |
|---|---|---|
| 10.1 Typecheck | Added `export const deliberateTypeError: string = 42;` | `npm run typecheck` exit 2. `npm run ci:build` exit 2. Lint, test, `validate:data` and build did not run |
| 10.2 Lint | Added a non-null assertion | `npm run lint` exit 1, rule `@typescript-eslint/no-non-null-assertion` |
| 10.3 Unit test | Changed the assertion in `src/App.test.tsx` | `npm test` exit 1. `npm run ci:build` exit 1. `validate:data` and build did not run |
| 10.4 End to end | Changed the heading assertion in `e2e/smoke.spec.ts` | `npm run test:e2e` exit 1, failure in both the `mobile` and `desktop` projects. Server stopped afterwards |
| 10.5 Revert and re-run | Reverted all four edits | Each file's SHA-256 hash is identical to its pre-change hash. `npm run ci:build` and `npm run test:e2e` re-ran at exit 0. No leftover markers |

## 5. First-run results of the build tasks (tasks 4.3, 5.2, 6.2, 7.2)

Typecheck, lint, unit tests and end-to-end tests each passed on the first run, with no configuration deviations from `design.md`.

One note: `src/main.tsx` imports `./App` without a file extension, because `tsconfig.app.json` does not set `allowImportingTsExtensions`.

## 6. Playwright projects that ran

| Project | Viewport | Result |
|---|---|---|
| `mobile` | 390 x 844 (Chromium, `isMobile`, `hasTouch`) | Passed |
| `desktop` | 1280 x 800 (Chromium) | Passed |

## 7. Not verified / limitations

- The Netlify hosted build was not run, and no Netlify command was run in this verification. The Netlify build is verified at I-16.
- The `netlify.toml` security headers and the Content-Security-Policy were not run locally. `vite preview` does not apply them. Header delivery is verified at I-16.
- The finding that a missing `netlify/functions` directory does not fail the build comes from an earlier local `netlify-cli build --offline` test recorded in `design.md`. It was not re-run in this verification, and it was not confirmed on Netlify's hosted build. The build notice about the non-existing directory is expected until I-06.
- Nothing was deployed.
- Nothing was committed or pushed.
- The only Node version used is 24.22.3. Other Node 24 minors and other platforms (Linux, macOS) were not tested. The Linux lockfile entries were checked by reading `package-lock.json` only, not by installing on Linux.
- `validate:data` and `generate:graph` are stubs and validate nothing. `ci:build` passes while the stub exists. I-03 must replace the `validate:data` stub with the real validator. `bix:cutout` is a stub until I-14.
- The unit test renders `App` to static markup in a Node environment. No DOM library is installed, so there is no in-browser component test beyond the Playwright smoke test.
- The rate-limit variable names in `.env.example` (`AI_RATE_LIMIT_MAX_REQUESTS`, `AI_RATE_LIMIT_WINDOW_SECONDS`) are a proposal to be confirmed in I-06.
- No `LICENSE` file exists. The licence decision is deferred by the owner.

## 8. Status

All commands listed in sections 1 to 4 ran on Node v24.22.3 and gave the results stated. No listed command failed or was left unrun, apart from the items in section 7, which are outside S0a's local verification. I-02a is verified by this report. The parent I-02, and I-02b and I-02c, remain unticked and out of scope.
