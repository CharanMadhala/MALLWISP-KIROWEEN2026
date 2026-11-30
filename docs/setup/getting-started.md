# Getting started

Audience: a developer who has just cloned the repository. Scope: sprint S0a (roadmap I-02a), which created the scaffold and tooling only. The app is one plain placeholder page. There is no router, design system, data, AI code or Netlify Function yet.

## 1. Prerequisites

- **Node 24** (major version 24 exactly). Pinned in `.nvmrc` (`24`), in `package.json` (`engines.node` is `>=24 <25`) and in `netlify.toml` (`NODE_VERSION = "24"`).
- **npm**, the version that ships with Node 24.

Check the Node version before anything else:

```bash
node --version
```

The output must start with `v24.`. `.npmrc` sets `engine-strict=true`, so `npm ci` and `npm install` fail on any other Node major instead of continuing with a warning. Do not work around this with another Node version.

## 2. Install

```bash
npm ci
```

One-time browser install for the end-to-end tests (Chromium only; the Playwright config uses no other browser):

```bash
npx playwright install chromium
```

`npm ci` does not download browsers. Run the browser install again only on a new machine or after a Playwright upgrade.

## 3. Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the Vite development server and serves the placeholder page. Vite prints the local URL. |
| `npm run build` | Runs `vite build` and writes `dist/`. It does not type-check; use `ci:build` for that. |
| `npm run preview` | Serves the contents of `dist/` after a build. Default port is 4173, the same port the end-to-end tests use, so stop it before running `test:e2e`. |
| `npm run typecheck` | `tsc -b` over `src/` and the config and e2e files. No files are emitted. |
| `npm run lint` | `eslint . --max-warnings 0`. A warning fails the run. |
| `npm test` | Vitest, once (non-watch). |
| `npm run test:e2e` | Playwright smoke test in two projects (see below). Local only; not part of `ci:build`. |
| `npm run ci:build` | `typecheck`, `lint`, `test`, `validate:data`, `build`, in that order, stopping at the first failure. Netlify will run this command. |

Run `npm run ci:build` before declaring work done, and `npm run test:e2e` locally before any deploy.

### End-to-end test

`npm run test:e2e` builds the app, starts `vite preview` on `127.0.0.1:4173` by itself, runs `e2e/smoke.spec.ts` and stops the server. The smoke test opens `/`, checks the page title and the visible `h1` containing "MallWisp", and fails on any console error or page error. It runs in two Chromium projects:

- `mobile`: 390 x 844 viewport, touch enabled.
- `desktop`: 1280 x 800 viewport.

If port 4173 is already in use the run fails instead of testing a stale server. Reports and artefacts go to `playwright-report/` and `test-results/` (both git-ignored).

## 4. Scripts: implemented and stub

| Script | Status | Replaced by |
|---|---|---|
| `dev`, `build`, `preview`, `typecheck`, `lint`, `test`, `test:e2e`, `ci:build` | Implemented | n/a |
| `validate:data` | **Stub** | I-03 (real dataset validator) |
| `generate:graph` | **Stub** | I-03 (graph generator) |
| `bix:cutout` | **Stub** | I-14 (Bix cutout pipeline) |

Each stub prints "not implemented yet", names the roadmap task that replaces it, writes no files and exits with status 0. The stub sources are `scripts/validate-data/index.mjs`, `scripts/generate-graph/index.mjs` and `scripts/bix-cutout/index.mjs`, each starting with a comment that marks it as a stub.

**Important:** because `validate:data` is a stub that exits 0, `npm run ci:build` passes while no data is validated. I-03 must replace the `validate:data` stub with the real validator. The `validate-dataset-on-change` hook runs `npm run --if-present validate:data` when a data JSON file is saved, so it currently reaches only the stub.

## 5. Project layout

```text
src/            application source: main.tsx, App.tsx (placeholder page); unit tests sit next to the code (App.test.tsx)
e2e/            Playwright end-to-end tests (smoke.spec.ts)
scripts/        stub scripts: validate-data/, generate-graph/, bix-cutout/
docs/           roadmap, decision records, this setup guide
design/         approved wireframes and static previews; NOT part of the app build
```

Config files at the repository root: `vite.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `eslint.config.js`, `tsconfig.json` (with `tsconfig.app.json` and `tsconfig.node.json`), `netlify.toml`, `.env.example`, `.nvmrc`, `.npmrc`.

Source files use relative imports only; there is no path alias. Nothing in `src/`, `index.html` or the tool configs imports, links or loads files from `design/`. The Vitest config lists `design/**` and `raw_references/**` only as exclusions, and ESLint ignores both folders.

Folders such as `src/app`, `src/features`, `src/domain`, `src/server`, `src/ui`, `data/` and `netlify/functions` do not exist yet. They are created by the sprint that first needs them.

## 6. Environment variables

`.env.example` lists the names the AI sprint (I-06) will use. All values are blank. Copy it to `.env` for local use; `.env` and `.env.local` are git-ignored, `.env.example` is not.

| Variable | Purpose |
|---|---|
| `AI_PROVIDER` | Primary AI provider: `gemini`, `gateway`, `local` or `scripted` |
| `AI_MODEL` | Model name for the primary provider |
| `MALLWISP_GEMINI_API_KEY` | Secret. Own Gemini key. Keep it out of Git |
| `LOCAL_AI_BASE_URL` | OpenAI-compatible local endpoint for development |
| `AI_RATE_LIMIT_MAX_REQUESTS` | Rate limit: maximum requests per window |
| `AI_RATE_LIMIT_WINDOW_SECONDS` | Rate limit: window length in seconds |

Notes:

- **Nothing reads these variables yet.** The Zod-validated environment module is deferred to I-06, because no S0a code reads an environment variable.
- The two rate-limit names are a proposal from the S0a design, to be confirmed in I-06.
- No secret may use the `VITE_` prefix: such variables are bundled into client code and become public.
- `NETLIFY_AI_GATEWAY_KEY` and `NETLIFY_AI_GATEWAY_URL` are injected by Netlify. Do not set them.

## 7. Netlify

`netlify.toml` sets the build command (`npm run ci:build`), publish directory (`dist`), `NODE_VERSION`, the single-page-app redirect (`/*` to `/index.html`, status 200) and security headers (a strict Content-Security-Policy with no `unsafe-eval`, `X-Content-Type-Options`, `Referrer-Policy`, and frame protection through `X-Frame-Options` and CSP `frame-ancestors`). It contains no secret or site identifier. Comments in the file list which later sprints may need to widen the CSP.

- **Nothing has been deployed.** No Netlify site was linked or changed, and no Netlify command was run. Deployment needs the owner's explicit approval (`deployment.md`).
- **Headers are not verified locally.** `vite preview` does not apply the headers in `netlify.toml`. Header delivery is verified during deployment readiness (roadmap task I-16).
- **Missing functions directory.** `netlify.toml` points `[functions] directory` at `netlify/functions`, which does not exist yet. A local `netlify-cli build` test during design completed with exit status 0 and printed a notice that the directory does not exist, so the notice is expected until I-06 creates the first function. That test used the CLI, not Netlify's hosted build; the first deploy preview (I-16) confirms it. If the hosted build fails on the missing directory, remove the `[functions]` block until I-06 rather than adding a placeholder file.

## 8. Dependencies

The manifest lists only the Locked_Stack tools that S0a uses. React Router, Zustand, Zod, Three.js, React Three Fiber, `sharp` and any background-removal library are not installed. Licences below were read from the `license` field of each installed package's `package.json`.

Named in the requirements:

| Package | Version installed | Purpose | Licence |
|---|---|---|---|
| `react`, `react-dom` | 19.3.1 | UI library | MIT |
| `vite` | 8.4.0 | Dev server and build | MIT |
| `@vitejs/plugin-react` | 6.3.0 | React support in Vite | MIT |
| `typescript` | 6.0.3 | Type checking (pinned to `~6.0.3`; `typescript-eslint` 8.74.0 does not support 6.1 or newer) | Apache-2.0 |
| `eslint` | 10.16.0 | Linting | MIT |
| `typescript-eslint` | 8.74.0 | TypeScript rules and parser for ESLint | MIT |
| `eslint-plugin-react-hooks` | 7.1.1 | React hooks lint rules | MIT |
| `vitest` | 5.1.2 | Unit tests | MIT |
| `@playwright/test` | 1.65.1 | End-to-end tests | Apache-2.0 |
| `@types/react`, `@types/react-dom` | 19.3.3, 19.3.0 | Type definitions for React | MIT |

Support packages beyond the named set (recorded under requirement 2.7):

| Package | Version installed | Purpose | Licence |
|---|---|---|---|
| `@types/node` | 24.19.4 | Node type definitions for config, e2e and tooling files (kept on the Node 24 line) | MIT |
| `globals` | 17.14.0 | Browser and Node global names for the ESLint flat config | MIT |
| `@eslint/js` | 10.0.1 | ESLint's recommended base rule set | MIT |

`eslint-plugin-react` is deliberately not used; its declared ESLint support stops before ESLint 10. No DOM test library is installed: the unit test renders the component to a string with `react-dom/server`, and the Playwright smoke test covers real rendering.

## 9. Deferred

- No `LICENSE` file and no `README.md` yet. The licence decision and the README (with Plinth/Uiverse attribution) are deferred; the licence is listed under open decisions in `docs/roadmap.md`.
- Design tokens, fonts, shared components and the app shell: sprint S0b. Router, journey state machine and persistence: sprint S0c.
