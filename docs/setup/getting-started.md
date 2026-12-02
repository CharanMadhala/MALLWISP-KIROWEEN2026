# Getting started

The project overview, scripts table, credits and licence status are in the [README](../../README.md). Environment variables, the local Netlify checks and the owner's deployment steps are in [docs/deployment/local-readiness.md](../deployment/local-readiness.md). This guide holds the developer details.

Audience: a developer who has just cloned the repository. Scope: sprints S0a (I-02a, scaffold and tooling), S0b (I-02b, tokens, fonts, shared UI and app shell) and S0c (I-02c, router, journey state, persistence, Start over), plus the engine and data sprints S1 (dataset, I-03), S2 (routing) and S4a (AI layer). The app is a router inside the app shell (S0c). Every screen is real (Welcome, Assistant, Editable list, Discovery, Planning, Start location, Route summary, Navigation with its in-journey controls, Store arrival and Completion, built in S4 to S8). `src/app/placeholders/` is now only a fallback for a route with no screen.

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

One-time browser install for the end-to-end tests:

```bash
npx playwright install chromium firefox webkit
```

Chromium runs the default suite (projects `mobile`, `desktop` and `tablet`). Firefox and WebKit are used only by the opt-in `npm run test:e2e:cross`. They need system libraries; add `--with-deps` where root access and a supported distribution exist. The S10 sandbox could not launch them (missing GTK, NSS and a newer glibc), so no cross-browser pass is claimed from there.

`npm ci` does not download browsers. Run the browser install again only on a new machine or after a Playwright upgrade.

## 3. Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the Vite development server and serves the app. Vite prints the local URL. |
| `npm run build` | Runs `vite build` and writes `dist/`. It does not type-check; use `ci:build` for that. |
| `npm run build:gallery` | Builds the component Gallery into `dist-gallery/` (`vite build --mode gallery`). Used by the end-to-end tests. Never part of `ci:build`. |
| `npm run preview` | Serves the contents of `dist/` after a build. Default port is 4173, the same port the end-to-end tests use, so stop it before running `test:e2e`. |
| `npm run typecheck` | `tsc -b` over `src/` and the config and e2e files. No files are emitted. |
| `npm run lint` | `eslint . --max-warnings 0`. A warning fails the run. |
| `npm test` | Vitest, once (non-watch). |
| `npm run test:e2e` | Playwright tests in two projects (see below). Local only; not part of `ci:build`. |
| `npm run check:sizes` | After `npm run build` and `npm run build:gallery`: prints the gzip size of the lazy map chunk (budget 600 KB) and of the production initial JavaScript (budget 200 KB, no Three.js), and exits 1 over budget. |
| `npm run ci:build` | `typecheck`, `lint`, `test`, `validate:data`, `build`, in that order, stopping at the first failure. Netlify will run this command. |

Run `npm run ci:build` before declaring work done, and `npm run test:e2e` locally before any deploy.

### End-to-end test

`npm run test:e2e` builds the app with the Gallery (`npm run build:gallery`), starts `vite preview` on `127.0.0.1:4173` by itself, runs the specs and stops the server. The specs are `smoke.spec.ts` (S0a), `shell.spec.ts` (page frame, header, footer, breakpoints), `csp.spec.ts` (applies the CSP from `netlify.toml`, fails on any violation or request to another origin) and `gallery.spec.ts` (keyboard use, focus rings, press offsets, reduced motion) and `map.spec.ts` (S3: map dev page, five floor tabs, route, WebGL-blocked fallback, CSP). Two more S3 specs run only on request: `S3_SHOTS=1 npx playwright test map-screenshots` writes review screenshots to `docs/testing/s3-screenshots/`; `S3_PERF=1 npx playwright test map-perf --project=desktop` writes `docs/testing/s3-perf.json`. Three S9a specs complete the picture: `quality-journey.spec.ts` (the unseeded demo journey from `/` to `/done` and the error paths), `quality-a11y.spec.ts` (axe on every screen, WCAG 2.x A and AA tags, serious and critical findings fail) and `quality-access.spec.ts` (reduced motion, 44 px tap targets on a phone, 3 px focus rings, keyboard-only journey). `S9_PERF=1 npx playwright test quality-perf --project=mobile` is an explicit run that writes `docs/testing/s9a-perf.json`; its LCP and frame rate come from throttled headless Chromium and are a proxy, not a phone measurement. `@axe-core/playwright` is a dev dependency (MPL-2.0, test only). The smoke test opens `/`, checks the page title and the visible `h1` containing "MallWisp", and fails on any console error or page error. It runs in two Chromium projects:

- `mobile`: 390 x 844 viewport, touch enabled.
- `desktop`: 1280 x 800 viewport.

If port 4173 is already in use the run fails instead of testing a stale server. Reports and artefacts go to `playwright-report/` and `test-results/` (both git-ignored).

## 4. Scripts: implemented and stub

| Script | Status | Replaced by |
|---|---|---|
| `dev`, `build`, `preview`, `typecheck`, `lint`, `test`, `test:e2e`, `ci:build` | Implemented | n/a |
| `validate:data` | Implemented (S1, I-03) | n/a. Checks every file in `data/mall/hollow-moon`, the valid fixtures and that generated files and JSON schemas are current. Exits 1 on any error. |
| `generate:graph` | Implemented (S1, I-03) | n/a. Writes `graph.json` and `landmarks.json` from the layouts. |
| `generate:schemas` | Implemented (S1, I-03) | n/a. Writes `data/schemas/*.schema.json` from the Zod schemas. |
| `bix:cutout` | **Stub** | I-14 (Bix cutout pipeline) |

`bix:cutout` prints "not implemented yet", names the roadmap task that replaces it, writes no files and exits with status 0 (`scripts/bix-cutout/index.mjs`). The dataset scripts are TypeScript run directly by Node 24 (type stripping), so use Node 24. See `docs/data/mall-dataset.md`.

`npm run ci:build` now validates the dataset. The `validate-dataset-on-change` hook runs `npm run --if-present validate:data` when a data JSON file is saved.

## 5. Project layout

```text
src/            application source: main.tsx, App.tsx (renders the router); unit tests sit next to the code
src/app/        S0c: route-table.ts (single route table), journey.ts (pure journey machine), session-schema.ts (Zod),
                session-persistence.ts, session-store.ts (Zustand), guards.ts, routes.tsx, router.tsx, RootLayout.tsx,
                useLeaveNavigationPrompt.ts, navigation-state.ts, placeholders/ (disposable screens)
src/ui/         shared UI library from S0b: tokens.css, fonts.css, icons.ts, cx.ts, render.ts (test helper),
                one folder per component (Button, Field, Checkbox, RadioGroup, Switch, Chip, Tabs, Card, Tile,
                Badge, Notice, Tooltip, Loader, Icon, BrandMark, Header, Footer, AppShell, ConfirmDialog) and layout/ (PageFrame,
                Main, Gutter, Stack, Row, Grid, Divider, Eyebrow, Highlight, NightScope)
src/features/store/       S8: Screen 11 (StoreScreen controller, StoreView) at /store/:storeId
src/features/completion/  S8: Screen 12 (DoneScreen controller, DoneView) at /done
src/domain/routing/  S2: pure routing engine (graph build, Dijkstra, Held-Karp, planner, checkpoints, instructions) with colocated tests;
                see docs/architecture/routing.md
src/server/     S4a: AI layer (providers, schemas, retry, handlers, prompts) with colocated offline tests; see docs/architecture/ai.md
netlify/functions/  S4a: thin .mts wrappers around the AI handlers (extract, location, health)
data/fixtures/  small test data: S2 routing graphs, S4a taxonomy fixtures, S1 layout and graph fixtures (valid/ and invalid/)
data/mall/hollow-moon/  S1: the proposed mall dataset (authored files plus generated graph.json and landmarks.json); data/schemas/ holds the Zod and JSON schemas
src/gallery/    the component Gallery page (not imported by the app)
e2e/            Playwright end-to-end tests (smoke, shell, csp, gallery, journey, navigation, checklist)
src/features/navigation/map/  S3: 3D map proof of concept (pure modules, lazy three/ renderer, dev page); see docs/architecture/map.md
map.html        third HTML entry: the map dev page (noindex, gallery mode only; open /map.html after `npm run build:gallery` or `npm run dev`)
gallery.html    second HTML entry for the component Gallery (noindex, built only in gallery mode)
scripts/        S1: validate-data/, generate-graph/, lib/, author-data/ (one-off authoring tool), test-support/; bix-cutout/ is still a stub
docs/           roadmap, decision records, this setup guide
design/         approved wireframes and static previews; NOT part of the app build
```

Config files at the repository root: `vite.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `eslint.config.js`, `tsconfig.json` (with `tsconfig.app.json` and `tsconfig.node.json`), `netlify.toml`, `.env.example`, `.nvmrc`, `.npmrc`.

Source files use relative imports only; there is no path alias. Nothing in `src/`, `index.html` or the tool configs imports, links or loads files from `design/`. The Vitest config lists `design/**` and `raw_references/**` only as exclusions, and ESLint ignores both folders.

Folders such as `src/features` do not exist yet. `src/domain/routing` and `data/fixtures` exist from S2, `src/server` and `netlify/functions` from S4a; the real mall data under `data/mall/` does not (I-03). They are created by the sprint that first needs them.

### Router, journey and session (S0c)
- **Add a route.** Add one entry to `ROUTE_TABLE` in `src/app/route-table.ts` (path, journey step, header step 0 to 7, header variant, title). If it is a new journey step, add it to `JOURNEY_STEPS` in `src/app/journey.ts` in order. Routes, guards, header step and variant and the page title all come from that table. Add the placeholder action in `src/app/placeholders/placeholder-actions.ts`.
- **Replace a placeholder.** No route uses one now. Build a new screen in `src/features/<name>/`, point its route in `src/app/routes.tsx` at it, complete its step with `sessionStore.getState().completeStep(step)` and move on with `navigateWithoutPause`. Keep one `h1` with `tabIndex={-1}`: the layout focuses it after each route change.
- **Session.** One key, `mallwisp.session`, `schemaVersion: 6`, holding completed steps, the selected store id, the paused flag, the shopping list (up to 20 items), the assistant draft text (up to 1,000 characters), the chosen product for each item (`chosenProducts`, item id to catalogue product id), the confirmed start (`start`: node id, label, floor), the lift, escalator or stairs `preference`, an optional `manualOrder` of store ids, the `removedStoreIds` (S6) and `navigation` (S7: anchor node, remaining stop order, confirmed checkpoint and instruction counts, reached, skipped and facility stop ids, and the stop just reached; S8 adds the items ticked as bought, the stores marked complete, the walking totals and the exit-guidance flag; the route is never stored, see decisions 0022 and 0023). A saved session from an older version is discarded with the notice. Stored text is parsed with the Zod schema in `src/app/session-schema.ts` before use. Changing the shape needs a new `SCHEMA_VERSION` and a migration or an accepted discard.
- **Guards.** Each route has a loader that replaces the URL with the earliest incomplete step when the step is not allowed. `/store/:storeId` also checks the id.
- **Dialogs.** `ConfirmDialog` (`src/ui/ConfirmDialog/`) is used for Start over and the pause prompt.

### Routing engine (S2)

- **Run the routing tests.** `npx vitest run src/domain` runs the unit and property tests (`npm test` runs them too, as part of `ci:build`).
- **Run the benchmark.** `npx vitest run src/domain/routing/routing.benchmark.test.ts` plans an 8-stop route on a generated five-floor graph of 2,000 nodes, 30 runs after 5 warm-ups, and fails if the median is 100 ms or more. It prints median, maximum, Node version and CPU model. It does not use the real mall graph, which does not exist yet (I-03).
- **Code and docs.** The engine has no React, DOM, file system or network imports. Algorithms, costs and limits: `docs/architecture/routing.md`. Report: `docs/testing/s2-verification.md`.

### AI layer (S4a)

- **Run the AI tests.** `npx vitest run src/server` runs every AI test (`npm test` runs them too). All of them use the scripted provider or an injected fake `fetch`; a test stubs the global `fetch` to throw, and a boundary test fails if any server test uses the real network. No API key and no network are needed.
- **No live call is made by any test or by CI.** To try a provider by hand, set the variables in `.env` yourself and call a handler from your own script. That check is the owner's (see `docs/decisions/0014-s4a-ai-adapter-choices.md`, unverified facts).
- **Taxonomy.** The extraction schema is built from a taxonomy object. Until `categories.json` exists (I-03), tests use `data/fixtures/valid/taxonomy-mini.json` and `taxonomy-alt.json`, and the deployed extract endpoint answers `config`.
- **Local model (Ollama).** Checked live in a sandbox; see `docs/testing/ollama-local-check.md` and the "Local AI for development" section below.
- **Scripted demo.** `AI_PROVIDER=scripted` (or no variables at all) answers the fixed demo prompt and a few recorded examples with no AI.
- **Code and docs.** Architecture: `docs/architecture/ai.md`. Endpoint contracts: `docs/api/ai-endpoints.md`. Report: `docs/testing/s4a-verification.md`.

### Design system (S0b)

- **Tokens.** `src/ui/tokens.css` holds every colour, spacing, radius, border, press, motion and font token as a CSS variable, plus the base styles and the reduced-motion rule. Components use `var(--token)` and never raw values. A midnight area is made with `NightScope`, which sets `data-night` and changes six tokens. Do not add a colour that is not in the approved table. The file starts with a comment that credits Plinth by Uiverse as the structural source and the approved MallWisp preview as the copied source.
- **Fonts.** `src/ui/fonts.css` has 12 `@font-face` rules: Space Grotesk 500, 600, 700 and Inter 400, 500, 600, each in `latin` and `latin-ext`, `woff2` only, `font-display: swap`. Vite copies the files to `dist/assets/` and no font is inlined, because the CSP allows `font-src 'self'` only. The rupee sign comes from the `latin-ext` files.
- **Icons.** Import only through `src/ui/icons.ts`, which uses deep paths such as `lucide-react/icons/check`. Never import the `lucide-react` root. Use the `Icon` component (2px stroke, 1.1em, hidden from assistive technology unless it has a label).
- **Add a component.** Create `src/ui/<Name>/<Name>.tsx`, `<Name>.module.css` and `<Name>.test.tsx`. One exported component per file, named export, relative imports, no inline `style`, no `dangerouslySetInnerHTML`. Test it with the `render` helper from `src/ui/render.ts`. Add every state to `src/gallery/Gallery.tsx`.
- **Gallery.** Run `npm run dev` and open `/gallery.html`, or run `npm run build:gallery`. The default `build` does not contain it.
- **Attribution.** The structure is based on Plinth by Uiverse. The README and the full attribution stay deferred with the licence decision.
- **Deferred components.** Confirm dialog (S0c), action sheet, radio card, steps list, sticky action bar, store sticker, Bix placeholder and speech bubble, and map tokens. Each is built by the first sprint that uses it. Real Bix art for the brand mark comes with I-14.

## 6. Environment variables

`.env.example` lists the names the AI layer (S4a, I-06) reads. All values are blank. Copy it to `.env` for local use; `.env` and `.env.local` are git-ignored, `.env.example` is not.

| Variable | Purpose |
|---|---|
| `AI_PROVIDER` | Primary AI provider: `gemini`, `gateway`, `local` or `scripted` |
| `AI_MODEL` | Model name for the primary provider |
| `MALLWISP_GEMINI_API_KEY` | Secret. Own Gemini key. Keep it out of Git |
| `LOCAL_AI_BASE_URL` | OpenAI-compatible local endpoint for development |
| `AI_RATE_LIMIT_MAX_REQUESTS` | Rate limit: maximum requests per window |
| `AI_RATE_LIMIT_WINDOW_SECONDS` | Rate limit: window length in seconds |
| `AI_TIMEOUT_MS` | Provider request timeout in milliseconds (default 8000) |

Notes:

- **`src/server/ai/env.ts` reads and validates these variables** (Zod) and fails closed to the scripted provider when `AI_PROVIDER` is missing, unknown or incomplete. Defaults: 20 requests per 60 seconds, 8000 ms timeout. The rate limit is in memory, per function instance, a soft limit only.
- The rate-limit names were confirmed in S4a (decision 0014).
- No secret may use the `VITE_` prefix: such variables are bundled into client code and become public.
- `NETLIFY_AI_GATEWAY_KEY` and `NETLIFY_AI_GATEWAY_URL` are injected by Netlify. Do not set them.

### Local AI for development (Ollama, CPU)

Use this to check the AI plumbing without spending credits. Do not use it to judge extraction quality. Full results: `docs/testing/ollama-local-check.md`.

1. Install [Ollama](https://ollama.com) and pull the tested model: `ollama pull qwen2.5:3b` (1.9 GB on disk, about 3 GB of RAM when loaded; fits a 16 GB laptop with no GPU).
2. Put these in `.env` (git-ignored). The two timeouts are development-only values at the maximum `env.ts` allows; never set them in Netlify:

   ```
   AI_PROVIDER=local
   AI_MODEL=qwen2.5:3b
   LOCAL_AI_BASE_URL=http://localhost:11434
   AI_TIMEOUT_MS=25000
   AI_TOTAL_TIMEOUT_MS=60000
   ```
3. Warm the model before a session (`ollama run qwen2.5:3b "hi"`), or start Ollama with `OLLAMA_KEEP_ALIVE=30m`. The first call after a load is much slower.

Known limits: on CPU the demo prompt takes about 20 s or more, and the browser client stops waiting after a fixed 8 s (`REQUEST_TIMEOUT_MS`, `LOCATION_TIMEOUT_MS`). So the Assistant screen will usually show the timeout alert or the demo fallback. Calling the handlers from a script works. A 3B model often drops budgets and invents brands or attributes, even though its output always passes the schema.

## 7. Netlify

`netlify.toml` sets the build command (`npm run ci:build`), publish directory (`dist`), `NODE_VERSION`, the single-page-app redirect (`/*` to `/index.html`, status 200) and security headers (a strict Content-Security-Policy with no `unsafe-eval`, `X-Content-Type-Options`, `Referrer-Policy`, and frame protection through `X-Frame-Options` and CSP `frame-ancestors`). It contains no secret or site identifier. Comments in the file list which later sprints may need to widen the CSP.

- **Nothing has been deployed.** No Netlify site was linked or changed, and no Netlify command was run. Deployment needs the owner's explicit approval (`deployment.md`).
- **Headers.** `vite preview` does not apply the headers in `netlify.toml`. In S10 (I-16a) they were verified against `netlify serve --offline`, the CLI's local emulation, and a browser journey showed no CSP violation. Delivery on a real Netlify site is still unverified (I-16b). Details: `docs/deployment/local-readiness.md`.
- **Functions directory.** `netlify.toml` points `[functions] directory` at `netlify/functions`, which S4a created with three wrappers (`extract.mts`, `location.mts`, `health.mts`). `netlify build --offline` bundled them and `netlify serve --offline` ran them with the scripted provider (S10). Netlify's real platform has not run them; the first deploy preview (I-16b) confirms that. `netlify.toml` was not changed, so no `/api` alias exists yet and the functions answer at `/.netlify/functions/<name>`.

## 8. Dependencies

The manifest lists the Locked_Stack tools used so far. `sharp` is added by S0d (see below); no background-removal library is installed. Licences below were read from the `license` field of each installed package's `package.json`.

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

Added by S0b (owner approved with the design, decision 0011):

| Package | Version installed | Purpose | Licence |
|---|---|---|---|
| `lucide-react` | 1.84.0 | Icons. This is the approved icon library of `design-system.md` section 8 | ISC |
| `@fontsource/inter` | 5.3.0 | Inter font files (self-hosted). Licence text ships in the package `LICENSE` file | OFL-1.1 (SIL Open Font License 1.1) |
| `@fontsource/space-grotesk` | 5.3.0 | Space Grotesk font files (self-hosted). Licence text ships in the package `LICENSE` file | OFL-1.1 (SIL Open Font License 1.1) |
| `fast-check` | 4.11.0 | Development only. Property tests for two helper functions | MIT |

Added by S0c (owner approved with the sprint plan, decision 0012). `zod` is also used by the S4a AI layer (no new package was added in S4a):

| Package | Version installed | Purpose | Licence |
|---|---|---|---|
| `react-router` | 8.5.3 | Routing: `createBrowserRouter`, loaders for guards, `useBlocker` for the pause prompt. Imported from `react-router` and `react-router/dom`; `react-router-dom` is not used | MIT |
| `zustand` | 5.1.0 | Session store (vanilla store with a React hook) | MIT |
| `zod` | 4.6.7 | Strict schema for the saved session. Runs with `jitless: true` because the CSP forbids `eval` | MIT |

Added by S3 (owner approved, plan question 7; `@react-three/drei` deliberately not used). Versions and licences read from the installed packages:

| Package | Version installed | Purpose | Licence |
|---|---|---|---|
| `three` | 0.187.0 | 3D engine for the map (lazy-loaded chunk only) | MIT |
| `@react-three/fiber` | 9.8.2 | React renderer for Three.js | MIT |
| `@types/three` | 0.187.0 | Development only. Type definitions | MIT |

Support packages beyond the named set (recorded under requirement 2.7):

| Package | Version installed | Purpose | Licence |
|---|---|---|---|
| `@types/node` | 24.19.4 | Node type definitions for config, e2e and tooling files (kept on the Node 24 line) | MIT |
| `globals` | 17.14.0 | Browser and Node global names for the ESLint flat config | MIT |
| `@eslint/js` | 10.0.1 | ESLint's recommended base rule set | MIT |

`eslint-plugin-react` is deliberately not used; its declared ESLint support stops before ESLint 10. No DOM test library is installed: the unit test renders the component to a string with `react-dom/server`, and the Playwright smoke test covers real rendering.

Added by S0d (owner approved; `sharp` only, no AI background-removal library):
| Package | Version installed | Purpose | Licence |
|---|---|---|---|
| `sharp` | 0.35.6 | Development only. Image decoding, resizing and WebP export for `npm run bix:cutout` | Apache-2.0 |

### Re-running the Bix cutouts

`npm run bix:cutout` rebuilds every sprite in `src/assets/bix/`, the generated `manifest.ts` and the review sheet `design/previews/bix-cutouts.html` from `raw_references/image_references/bix/` (the private folder must be present). Add `-- --pose <name>` to rebuild one pose, or `-- --measure` to print component boxes for pinning crops. Crops and options live in `scripts/bix-cutout/config.ts`. Approval flags in the manifest are kept across runs. Details: `bix.md` section 9 and decision 0018.

## 9. Deferred

- No `LICENSE` file. The licence decision is deferred; the README says it is pending, and it is listed under open decisions in `docs/roadmap.md`. The README (with the Plinth and Uiverse attribution) exists since S10.
