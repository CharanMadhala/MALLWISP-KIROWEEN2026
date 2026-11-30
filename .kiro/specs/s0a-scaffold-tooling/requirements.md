Roadmap: I-02a
Mode: Initial

# Requirements Document

## Introduction

This spec covers sprint S0a, roadmap sub-entry I-02a, the first of three sub-entries of roadmap task I-02 ("Project scaffold, repository and app shell"). The owner split I-02 into sub-entries in `docs/roadmap.md`, and approved that roadmap edit in the same change as this requirements update. The parent entry I-02 keeps its ID, is not renumbered, and is ticked by hand only after I-02a, I-02b and I-02c are all ticked.

| Sub-entry | Sprint | Spec folder | Content | Depends on | Status |
|---|---|---|---|---|---|
| I-02a | S0a | `s0a-scaffold-tooling` | Repository files, Vite + React + TypeScript app that renders a plain placeholder page, lint, typecheck, unit and end-to-end test tooling, scripts, `netlify.toml`, `.env.example`, setup documentation | I-01 | This spec |
| I-02b | S0b | `s0b-tokens-shell` | Design tokens, self-hosted fonts, shared UI components, app shell (header, footer, progress indicator) | I-02a | Later spec, out of scope |
| I-02c | S0c | `s0c-router-journey` | React Router, journey state machine, route guards, Zustand persistence, Start over dialog | I-02b | Later spec, out of scope |

The `Roadmap:` header of each spec lists only its own sub-ID (this spec: `I-02a`), so the `update-task-checkbox` hook cannot tick the parent I-02. The final tasks of the S0c spec, when written, must include a manual reminder to tick parent I-02 only if I-02a, I-02b and I-02c are all ticked.

I-14 (Bix cutout pipeline) is a separate task and is also out of scope. S0a produces nothing visual.

Owner decisions applied in this version: the licence is deferred (no `LICENSE` file in S0a); Node 24 is installed by the owner before verification; the three stub scripts print a message and exit 0.

### Objective

Give the team a clean, reproducible project foundation: a repository that installs, type-checks, lints, tests, builds and runs end-to-end on a pinned Node version, with a Netlify configuration ready for later deployment, so that every later sprint starts from a working quality gate.

### User problem

The repository currently holds only documents, the locked design and Kiro configuration. There is no `package.json`, no application code and no quality gate. The `update-task-checkbox` and `validate-dataset-on-change` hooks and the `ci:build` gate named in `deployment.md` cannot work until the scaffold exists. Later sprints (S0b, S0c, I-03 onward) cannot be built or verified without it.

### User flow (developer flow)

1. A developer clones the repository and installs Node 24 and npm.
2. The developer runs `npm ci`, then `npm run dev` to see the placeholder page.
3. The developer runs `npm run ci:build` to run typecheck, lint, unit tests, the `validate:data` stub and the production build.
4. The developer runs `npm run test:e2e` to run the Playwright smoke test on a mobile viewport and a desktop viewport.
5. The developer reads `docs/setup/` for prerequisites, scripts, environment variables and the status of each stub.

### UI/UX requirements

The only user-visible output is a plain placeholder page. It uses no design tokens, fonts, shared components, shell, router or Bix art. Those belong to S0b and S0c.

### Data requirements

No mall dataset, catalogue, graph or fixtures are created. The `validate:data` script is a plain stub that prints a "not implemented yet" message and exits with status 0. The real validator belongs to I-03 (S1), which must replace the stub, because the `validate-dataset-on-change` hook runs `npm run --if-present validate:data`.

### AI responsibilities

None. No AI provider adapter, prompt, server handler or Netlify Function is created. `.env.example` only documents variable names for the later AI sprint (I-06).

### Dependencies

- I-01 (design lock) is complete. `design/` is the later visual target and is never imported, linked or loaded by the build (decision 0007).
- Steering inputs: `development-workflow.md`, `sprint-and-spec-guide.md`, `engineering-standards.md` section 1, `engineering-practices.md` sections 1, 12 and 17, `deployment.md` sections 4 and 8, `documentation-governance.md`, `dataset-engineering.md` (stub only).
- Local tooling: Node 24 and npm. Precondition: the owner installs Node 24 on the verification machine before any verification runs, and all verification runs on Node 24. The tasks stage includes a `node --version` check before any other command runs.
- Network access to the npm registry for installation, and to the Playwright browser download for the one-time browser install.

### Out of scope

Design tokens, fonts, shared UI components, app shell, React Router, journey state machine, Zustand, Zod, Three.js, React Three Fiber, Bix assets and cutouts, dataset files, server handlers, Netlify Functions, AI code, a Zod-validated environment module (deferred, see Requirement 9), a `LICENSE` file (the licence is deferred; the owner will look into it later), a README with Plinth/Uiverse attribution (a later documentation item), any deploy, and any push to a remote.

## Glossary

- **Scaffold**: The set of repository files, configuration and scripts created by this spec.
- **Repository**: The Git repository at the workspace root.
- **Pinned_Node_Version**: Major version 24 of Node.js, as required by `deployment.md` section 4.
- **Placeholder_Page**: The single plain page rendered by the minimal application: no tokens, fonts, shell, router or product content.
- **CI_Gate**: The npm script `ci:build`, which runs typecheck, lint, unit tests, the data validation stub and the production build in that order.
- **Stub_Script**: An npm script whose real implementation belongs to a later roadmap task and whose current implementation only prints a "not implemented yet" message and exits with status 0.
- **Dataset_Directory**: The directory `data/mall/hollow-moon/`, defined in `mall-data.md` section 9.
- **Smoke_Test**: A Playwright test that loads the Placeholder_Page and asserts that it renders.
- **Mobile_Project**: The Playwright project that runs with a 390 x 844 viewport.
- **Desktop_Project**: The Playwright project that runs with a desktop viewport 1280 pixels wide.
- **Netlify_Config**: The file `netlify.toml` at the repository root.
- **Env_Example**: The file `.env.example` at the repository root.
- **Locked_Stack**: The technology list in `engineering-standards.md` section 1.
- **Setup_Docs**: The documentation under `docs/setup/` that describes prerequisites, install, scripts, environment variables and test commands.
- **Verification_Report**: The written result of the sprint validation task, listing every command run, its exit status and the Node version used.
- **Roadmap_Sub_Entry**: A lettered entry of `docs/roadmap.md` (I-02a, I-02b, I-02c) that belongs to the parent entry I-02.

## Requirements

### Requirement 1: Repository ignore list

**User Story:** As the project owner, I want a correct ignore list, so that build output, local settings and secrets stay out of the repository.

The licence is deferred by owner decision and is not part of this requirement.

#### Acceptance Criteria

1. THE Scaffold SHALL keep every existing entry of `.gitignore` unchanged.
2. IF a build, test or tooling output path produced by the Scaffold is not matched by `.gitignore`, THEN THE Scaffold SHALL append the missing pattern to `.gitignore` without removing or reordering existing patterns.
3. WHEN `git check-ignore` is run on `node_modules`, `dist`, `coverage`, `playwright-report`, `test-results`, `.env` and `.env.local`, THE Repository SHALL report each path as ignored.
4. WHEN `git check-ignore` is run on `.env.example`, THE Repository SHALL report the path as not ignored.
5. THE Scaffold SHALL leave the Git remotes, the remote branches and every Netlify site setting unchanged.

### Requirement 2: Pinned runtime and package manifest

**User Story:** As a developer, I want one pinned Node version and a lockfile, so that installs and builds behave the same on every machine and on Netlify.

#### Acceptance Criteria

1. THE Scaffold SHALL declare the Pinned_Node_Version in `.nvmrc`, in the `engines.node` field of `package.json` and in `NODE_VERSION` of the Netlify_Config.
2. THE `package.json` file SHALL be marked private, SHALL use npm as the package manager and SHALL be accompanied by a committed `package-lock.json`.
3. WHEN `npm ci` is run on a clean checkout with the Pinned_Node_Version, THE Scaffold SHALL install all dependencies with exit status 0.
4. THE `package.json` file SHALL list only dependencies from the Locked_Stack that S0a uses: Vite, React, React DOM, TypeScript, ESLint with its TypeScript and React plugins, Vitest and Playwright, together with their type packages.
5. THE `package.json` file SHALL exclude React Router, Zustand, Zod, Three.js, React Three Fiber, sharp and any background-removal library.
6. WHEN the sprint validation task starts, THE sprint validation task SHALL run `node --version` before any other verification command and SHALL record the output in the Verification_Report.
7. WHERE a dependency is added that is not named in requirement 2.4, THE Scaffold SHALL record the dependency, its purpose and its licence in the Setup_Docs and SHALL obtain owner approval before the dependency is kept.

### Requirement 3: Minimal application with a placeholder page

**User Story:** As a developer, I want a minimal React application that builds and renders a plain page, so that tooling can be verified without any design or routing work.

#### Acceptance Criteria

1. THE Scaffold SHALL provide a Vite, React and TypeScript application whose `tsconfig` files enable TypeScript strict mode.
2. WHEN `npm run build` is run, THE Scaffold SHALL produce a `dist` directory that contains `index.html` and exits with status 0.
3. WHEN `npm run dev` is started, THE Scaffold SHALL serve the Placeholder_Page from the Vite development server.
4. WHEN `npm run preview` is started after a successful build, THE Scaffold SHALL serve the contents of `dist`.
5. THE Placeholder_Page SHALL render one `h1` element whose text contains "MallWisp".
6. THE `index.html` file SHALL declare `lang="en"`, a viewport meta tag and a document title that contains "MallWisp".
7. THE Placeholder_Page SHALL render without design tokens, self-hosted fonts, a router, a shell, images or product copy.
8. THE Scaffold SHALL exclude every import, link, script reference, stylesheet reference and build configuration path that points into the `design/` directory.
9. WHEN the text `design/` is searched in `src/`, `index.html`, the Vite configuration, the Vitest configuration and the Playwright configuration, THE search SHALL find no path that points into the `design/` directory, where an entry in an `exclude` or ignore list that keeps `design/` out is not a path that points into it.

### Requirement 4: Lint, typecheck and unit test tooling

**User Story:** As a developer, I want lint, typecheck and unit tests wired to npm scripts, so that every sprint can be checked with a single command.

#### Acceptance Criteria

1. WHEN `npm run typecheck` is run, THE Scaffold SHALL run the TypeScript compiler without emitting files over every TypeScript source in the project and exit with status 0 when no type error exists.
2. IF a TypeScript source contains a type error, THEN `npm run typecheck` SHALL exit with a non-zero status.
3. WHEN `npm run lint` is run, THE Scaffold SHALL run ESLint over the application source, test files, scripts and configuration files and exit with status 0 when no lint error exists.
4. IF an ESLint rule violation of severity error exists, THEN `npm run lint` SHALL exit with a non-zero status.
5. THE ESLint configuration SHALL ignore `dist`, `coverage`, `playwright-report`, `test-results`, `node_modules`, `design/` and `raw_references/`.
6. WHEN `npm test` is run, THE Scaffold SHALL run Vitest once in non-watch mode and exit with status 0 when every test passes.
7. IF a Vitest test fails, THEN `npm test` SHALL exit with a non-zero status.
8. THE Scaffold SHALL include at least one Vitest unit test that passes.
9. THE Vitest configuration SHALL exclude the Playwright end-to-end specs, `design/` and `raw_references/` from test collection.

### Requirement 5: End-to-end test tooling with a smoke test

**User Story:** As a developer, I want Playwright configured with a mobile project and a desktop project and one smoke test, so that the end-to-end path is proven before any feature depends on it.

#### Acceptance Criteria

1. THE Playwright configuration SHALL define a Mobile_Project with a 390 x 844 viewport and a Desktop_Project with a viewport 1280 pixels wide.
2. WHEN `npm run test:e2e` is run on a clean checkout whose Playwright browsers are installed, THE Scaffold SHALL start the application server by itself, run the Smoke_Test in both projects and stop the server afterwards.
3. THE Smoke_Test SHALL load the root path `/`, assert that the `h1` element of the Placeholder_Page is visible and assert that the page logged no console error.
4. IF the Smoke_Test fails in either project, THEN `npm run test:e2e` SHALL exit with a non-zero status.
5. THE Playwright configuration SHALL write reports and artefacts only to `playwright-report` and `test-results`.
6. THE Setup_Docs SHALL state the one-time command that installs the Playwright browsers used by the configuration.
7. THE CI_Gate SHALL exclude `test:e2e`, in line with `deployment.md` section 4.

### Requirement 6: Package scripts and stubs

**User Story:** As a developer, I want every script named in `engineering-practices.md` section 12 to exist, with later-sprint scripts clearly marked as stubs, so that the hooks and the CI_Gate work now and later sprints replace stubs without renaming scripts.

#### Acceptance Criteria

1. THE `package.json` file SHALL define the scripts `dev`, `build`, `preview`, `typecheck`, `lint`, `test`, `test:e2e`, `validate:data`, `generate:graph`, `bix:cutout` and `ci:build`.
2. THE script `ci:build` SHALL run `typecheck`, `lint`, `test`, `validate:data` and `build` in that order and stop at the first script that exits with a non-zero status.
3. WHEN `npm run ci:build` is run with the Pinned_Node_Version, THE Scaffold SHALL exit with status 0.
4. WHEN `npm run validate:data` is run, THE `validate:data` script SHALL print a message that states "not implemented yet", identifies the script as a stub awaiting roadmap task I-03, states that no data was validated, and exit with status 0.
5. WHEN `npm run generate:graph` is run, THE `generate:graph` script SHALL print a message that states "not implemented yet" and identifies the script as a stub awaiting roadmap task I-03, write no files and exit with status 0.
6. WHEN `npm run bix:cutout` is run, THE `bix:cutout` script SHALL print a message that states "not implemented yet" and identifies the script as a stub awaiting roadmap task I-14, write no files and exit with status 0.
7. THE source file of each Stub_Script SHALL begin with a comment that marks the file as a stub and names the roadmap task that replaces the file.
8. WHEN `npm run --if-present validate:data` is run, THE Scaffold SHALL run the `validate:data` script, so that the `validate-dataset-on-change` hook reaches the stub.
9. THE Stub_Scripts SHALL reside in `scripts/validate-data/`, `scripts/generate-graph/` and `scripts/bix-cutout/`, as laid out in `engineering-practices.md` section 1.
10. THE Stub_Scripts SHALL run with the Pinned_Node_Version and without any dependency beyond the Locked_Stack.
11. THE Setup_Docs SHALL state that the real implementations arrive in I-03 (`validate:data`, `generate:graph`) and I-14 (`bix:cutout`), and that I-03 must replace the `validate:data` stub with the real validator, because `ci:build` passes while the stub exists and the `validate-dataset-on-change` hook runs `npm run --if-present validate:data`.

### Requirement 7: Folder skeleton and path aliases

**User Story:** As a developer, I want only the folders that S0a actually needs, so that the layout follows `engineering-practices.md` section 1 without empty placeholder directories.

#### Acceptance Criteria

1. THE Scaffold SHALL create only directories that contain at least one file that S0a uses.
2. THE Scaffold SHALL exclude `.gitkeep` files and empty placeholder files that exist only to preserve a future directory.
3. THE Scaffold SHALL exclude the directories `src/app`, `src/features`, `src/domain`, `src/server`, `src/ui`, `src/assets`, `data` and `netlify/functions` unless a file in the directory is used by S0a.
4. THE Setup_Docs SHALL document the location of the application source, the unit tests, the end-to-end tests and the scripts.
5. WHERE the design adopts a path alias, THE Scaffold SHALL configure the alias so that it resolves identically in the TypeScript compiler, Vite, Vitest and ESLint.
6. IF the design does not justify a path alias, THEN THE Scaffold SHALL use relative imports only.

### Requirement 8: Netlify configuration

**User Story:** As the project owner, I want `netlify.toml` ready with the build gate, Node version and security headers, so that a later approved deploy needs no configuration work.

#### Acceptance Criteria

1. THE Netlify_Config SHALL set the build command to `npm run ci:build`, the publish directory to `dist` and the functions directory to `netlify/functions`.
2. THE Netlify_Config SHALL set `NODE_VERSION` to the Pinned_Node_Version.
3. THE Netlify_Config SHALL define the redirect from `/*` to `/index.html` with status 200.
4. THE Netlify_Config SHALL define response headers for all paths that include a Content-Security-Policy, `X-Content-Type-Options: nosniff`, a Referrer-Policy and frame protection through both `X-Frame-Options` and the CSP `frame-ancestors` directive.
5. THE Content-Security-Policy SHALL permit only the resources that the built Placeholder_Page loads, and SHALL permit no `unsafe-eval` source.
6. THE Netlify_Config SHALL contain a comment that states which later sprints are expected to widen the Content-Security-Policy (fonts, map rendering, AI endpoints).
7. THE Netlify_Config SHALL contain no secret, token, site identifier or environment-specific value.
8. WHEN the built `dist/index.html` is inspected, THE file SHALL contain no inline script and no inline style that the Content-Security-Policy would block.
9. THE Setup_Docs SHALL state that header delivery is not verified locally by `vite preview` and is verified during deployment readiness (roadmap task I-16).
10. IF the Netlify build requires the `netlify/functions` directory to exist, THEN THE design SHALL record the Netlify documentation that states this and SHALL create the directory with the minimum content that Netlify accepts.

### Requirement 9: Environment example

**User Story:** As a developer, I want `.env.example` to list the configuration names the AI sprint will need, so that the contract is visible before any code reads it.

#### Acceptance Criteria

1. THE Env_Example SHALL list `AI_PROVIDER`, `AI_MODEL`, `MALLWISP_GEMINI_API_KEY`, `LOCAL_AI_BASE_URL` and the AI endpoint rate-limit settings.
2. THE Env_Example SHALL contain no real value, credential or token, and SHALL leave secret variables empty.
3. THE Env_Example SHALL document, in comments, the allowed values of `AI_PROVIDER` as `gemini`, `gateway`, `local` and `scripted`, as defined in `ai-and-data-integrity.md` section 8.
4. THE Env_Example SHALL state in a comment that no secret variable uses the `VITE_` prefix.
5. THE Env_Example SHALL exclude `NETLIFY_AI_GATEWAY_KEY` and `NETLIFY_AI_GATEWAY_URL` as settable values, because Netlify injects them.
6. THE Scaffold SHALL defer the Zod-validated environment module to roadmap task I-06, because no S0a code reads an environment variable, and the Setup_Docs SHALL record the deferral.

### Requirement 10: Setup documentation and planning documents

**User Story:** As a new contributor, I want accurate setup documentation and an up-to-date roadmap, so that I can continue from the files alone.

#### Acceptance Criteria

1. THE Setup_Docs SHALL state the prerequisites (Node 24, npm), the install command, the Playwright browser install command, the run, test and build commands, the purpose and status (implemented or stub) of every script, and the Env_Example variables.
2. THE Setup_Docs SHALL distinguish implemented scripts from Stub_Scripts and SHALL name the roadmap task that replaces each Stub_Script.
3. THE Setup_Docs SHALL contain no secret and no claim of functionality that S0a does not implement and verify.
4. WHEN S0a is verified, THE roadmap `docs/roadmap.md` SHALL show Roadmap_Sub_Entry I-02a as ticked with status Verified, SHALL leave I-02b, I-02c and the parent I-02 unticked, and SHALL keep the identifier I-02 unchanged.
5. THE sprint table in `docs/roadmap.md` SHALL list S0a, S0b and S0c with their spec folders and a separate entry for I-14.
6. WHEN S0a is verified, THE file `docs/kiro-setup-overview.txt` SHALL replace the statement that app code is planned and not yet created with a statement of what S0a created.
7. THE `Roadmap:` header of this spec SHALL list only I-02a, so that the `update-task-checkbox` hook cannot tick the parent I-02.
8. THE S0a `tasks.md` SHALL NOT tick the parent I-02.
9. WHERE the owner approves the split of I-02 as a decision record, THE Scaffold SHALL add a record in `docs/decisions/` that follows `documentation-governance.md` section 6.

### Requirement 11: Scope boundary

**User Story:** As the project owner, I want S0a limited to scaffold and tooling, so that S0b, S0c and I-14 are not started by accident.

#### Acceptance Criteria

1. THE Scaffold SHALL exclude every item in the "Out of scope" list of this document.
2. IF an implementation step needs an item from the "Out of scope" list, THEN THE implementer SHALL stop and ask the owner before proceeding.
3. THE Scaffold SHALL leave the content of `design/`, `raw_references/`, `.kiro/steering/`, `.kiro/skills/` and `.kiro/hooks/` unchanged.

### Requirement 12: Verification and honest reporting

**User Story:** As the project owner, I want the sprint to be accepted only on commands that actually ran, so that I can trust the reported status.

#### Acceptance Criteria

1. WHEN the sprint validation task runs on Node 24, THE Verification_Report SHALL list each command executed, its exit status and the Node version used, for `npm ci`, `npm run ci:build`, `npm run test:e2e`, `npm run --if-present validate:data`, `npm run generate:graph` and `npm run bix:cutout`.
2. WHEN the sprint validation task runs, THE Verification_Report SHALL list the `git check-ignore` results required by Requirement 1.
3. WHEN the sprint validation task runs, THE Verification_Report SHALL list the result of the search required by Requirement 3.9.
4. IF any verification command fails or does not run, THEN THE Verification_Report SHALL state the failure or the omission and THE sprint SHALL remain incomplete.
5. THE Verification_Report SHALL state a test as passed only when the test ran in the same session and exited with status 0.
6. IF the major version reported by `node --version` is not 24, THEN THE sprint validation task SHALL stop before running any other verification command, SHALL record the reported version and SHALL NOT mark the sprint verified.
7. THE Verification_Report SHALL claim verification only for commands run on Node 24.

## Edge Cases

The following failure scenarios are covered by acceptance criteria above:

- Wrong Node major on the verification machine: Requirements 2.6, 12.6 and 12.7.
- Playwright browsers not installed: Requirement 5.6 (the documented install command).
- A failing step inside `ci:build`: Requirement 6.2 (stops at the first failure).
- Playwright specs collected by Vitest, or design files linted: Requirements 4.5 and 4.9.
- A stub passing `ci:build` while validating nothing: Requirements 6.4 and 6.11 (I-03 must replace the stub).
- Netlify requires a directory that does not exist: Requirement 8.10.
- A local build passing while the deployed headers differ: Requirement 8.9.
- The parent I-02 checkbox ticked early by the `update-task-checkbox` hook: Requirements 10.7 and 10.8.


## Open Items for Owner Approval

### Resolved by owner decisions

1. **Licence (formerly Requirement 1.1).** Deferred. The owner will look into it later. S0a creates no `LICENSE` file and records no licence holder, year or hackathon licence question. The deferral is listed under "Open decisions" in `docs/roadmap.md`.
2. **Node 24 on the development machine (Requirements 2.6, 12.6 and 12.7).** The owner installs Node 24. Verification runs only on Node 24, after a `node --version` check. No result from another Node major is reported as verification.
3. **Hook behaviour for I-02 (Requirement 10.7).** I-02 is split into sub-entries I-02a, I-02b and I-02c in `docs/roadmap.md`, with parent I-02 ticked by hand only after all three are ticked. This spec's `Roadmap:` header lists only I-02a. The S0c spec's final tasks must carry a manual reminder to tick the parent.
4. **Stub exit codes (Requirements 6.4 to 6.6).** The earlier exit-code rules are removed. All three stubs print a "not implemented yet" message and exit 0, so `ci:build` passes. I-03 must replace the `validate:data` stub with the real validator (Requirement 6.11).

### Still open (defaults apply until the owner decides)

5. **Unit-test tooling (Requirement 4.8).** A pure TypeScript unit test needs no extra libraries. A React component test would need a DOM environment and Testing Library, which are not in the Locked_Stack. Default: no DOM libraries in S0a; the smoke test covers rendering.
6. **Playwright browsers (Requirement 5.1).** Default: Chromium only, for both projects, with the mobile project using a 390 x 844 viewport. `engineering-practices.md` section 8 lists broader browser support, but S0a does not need WebKit or Firefox. Say if you want more.
7. **Rate-limit variable names (Requirement 9.1).** The steering files name the setting but not its variables. Default: the design proposes names and the owner approves them with the design.
8. **Decision record for the I-02 split (Requirement 10.9).** The split is a plan change. Default: add a short record in `docs/decisions/` once you confirm.
9. **README (Out of scope).** Default: no `README.md` in S0a; the Plinth/Uiverse attribution and the README belong to a later documentation item. The Setup_Docs live in `docs/setup/`.
10. **Netlify functions directory (Requirement 8.10).** Whether Netlify requires the directory to exist is unverified. The design stage will check Netlify's documentation and report.
