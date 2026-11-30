# Design Document: S0a Scaffold and Tooling

## Overview

Roadmap: I-02a. Mode: Initial. Requirements: `.kiro/specs/s0a-scaffold-tooling/requirements.md` (approved).

S0a creates the project foundation and no product behaviour: a pinned Node 24 toolchain, a Vite + React + TypeScript app that renders one plain page, lint, typecheck, unit and end-to-end test tooling, the `ci:build` gate, three stub scripts, `netlify.toml`, `.env.example`, setup documentation and a decision record for the I-02 split. Nothing visual, no router, no tokens, no data, no AI.

### Design principles

- **Smallest working scaffold.** Every file exists because a requirement or a script needs it. No empty placeholder folders (Requirement 7).
- **One honest gate.** `ci:build` is the single command that proves the project is sound. It is the same command Netlify will run (Requirement 8.1).
- **Versions are measured, not assumed.** Section "Version research" lists what the npm registry and Netlify returned on 30 November 2026, and where the newest release cannot be used.
- **Steering is not edited.** The design works within `.kiro/steering/` as written. Where research found a fact that steering marks "unverified", it is reported here and left for the owner.

### Version research (30 November 2026)

Sources: `npm view` against the npm registry, the `create-vite` 9.4.0 template, Netlify documentation (`docs.netlify.com/llms.txt` and the pages it links), and one local experiment with `netlify-cli build`.

| Tool | Newest stable | Chosen | Node engines (declared) | Reason |
|---|---|---|---|---|
| Vite | 8.4.0 | `^8.4.0` | `^20.19.0 \|\| >=22.12.0` | Current stable; runs on Node 24 |
| `@vitejs/plugin-react` | 6.3.0 | `^6.3.0` | `^20.19.0 \|\| >=22.12.0` | Peer `vite ^8.0.0` |
| React, React DOM | 19.3.1 | `^19.3.1` | any | Current stable |
| `@types/react`, `@types/react-dom` | 19.3.3, 19.3.0 | same, caret | n/a | Match React 19 |
| TypeScript | 7.0.2 | **`~6.0.3`** | `>=16.20.0` | See decision D1: `typescript-eslint` 8.74.0 declares peer `typescript >=4.8.4 <6.1.0`, so 7.0.2 cannot be installed beside it without overriding peers |
| ESLint | 10.16.0 | `^10.16.0` | `^20.19.0 \|\| ^22.13.0 \|\| >=24` | Current stable; runs on Node 24 |
| `@eslint/js` | 10.0.1 | `^10.0.1` | same as ESLint | Peer `eslint ^10.0.0` |
| `typescript-eslint` | 8.74.0 | `^8.74.0` | `^18.18.0 \|\| ^20.9.0 \|\| >=21.1.0` | Peer `eslint ^8.57 \|\| ^9 \|\| ^10` |
| `eslint-plugin-react-hooks` | 7.1.1 | `^7.1.1` | `>=18` | Peer `eslint` up to `^10.0.0`; flat preset `configs.flat.recommended` documented in the plugin README |
| `eslint-plugin-react` | 7.37.5 | **not used** | n/a | Peer `eslint` stops at `^9.7`; see decision D2 |
| `globals` | 17.14.0 | `^17.14.0` | n/a | Browser and Node global sets for flat config |
| Vitest | 5.1.2 | `^5.1.2` | `^22.12.0 \|\| ^24.0.0 \|\| >=26.0.0` | Peer `vite ^6.4 \|\| ^7 \|\| ^8`; runs on Node 24 |
| `@playwright/test` | 1.65.1 | `^1.65.1` | `>=20` | Current stable |
| `@types/node` | 26.6.11 | **`^24.19.4`** | n/a | The `create-vite` template tracks Node 26 types; this project runs on Node 24, so the types must not describe APIs Node 24 lacks |

Observations that shaped the design:

- `create-vite` 9.4.0 now scaffolds `typescript ~7.0.2` and `oxlint`. The Locked_Stack names ESLint, so the template is a layout reference only.
- Node 24 satisfies every engine range above. The local machine currently reports Node 22.16.0 (`node --version`); that is the owner's pending Node 24 install (Requirement 2.6 and 12.6) and S0a verification does not start until it is done.
- Netlify documents a 60-second synchronous function limit (`/build/functions/configuration`). `deployment.md` section 13 still marks this "not verified". S0a creates no function and does not edit steering; the observation is passed to roadmap task I-16.

## Architecture

### Repository layout after S0a

Only files S0a uses are created. Directories not listed (`src/app`, `src/features`, `src/domain`, `src/server`, `src/ui`, `src/assets`, `data`, `netlify/functions`) do not exist yet.

```text
.nvmrc                      24
.npmrc                      engine-strict=true            (decision D5)
.env.example
.gitignore                  unchanged unless verification finds a gap
netlify.toml
package.json, package-lock.json
index.html
eslint.config.js
tsconfig.json, tsconfig.app.json, tsconfig.node.json
vite.config.ts, vitest.config.ts, playwright.config.ts
src/
  main.tsx                  mounts <App/>
  App.tsx                   the Placeholder_Page
  App.test.tsx              unit test (render to string, no DOM library)
e2e/
  smoke.spec.ts             Playwright Smoke_Test
scripts/
  validate-data/index.mjs   stub (I-03 replaces)
  generate-graph/index.mjs  stub (I-03 replaces)
  bix-cutout/index.mjs      stub (I-14 replaces)
docs/
  setup/getting-started.md  Setup_Docs
  decisions/0010-split-i-02-into-sub-entries.md
```

Edited, not created: `docs/roadmap.md` (I-02a ticked at validation), `docs/kiro-setup-overview.txt` (one line, see Components 11).

### Path aliases: dropped

Alternatives: (a) `@/` alias for `src/`; (b) relative imports only.

An alias must resolve identically in four tools (TypeScript `paths`, Vite `resolve.alias`, Vitest, ESLint's import resolution) or one of them breaks silently (Requirement 7.5). S0a has three source files and no cross-folder imports, so an alias has no use. TypeScript 6 also deprecates `baseUrl`, which `paths` historically relied on. **Recommendation: (b).** Adding `@/` later is a three-file change (tsconfig, Vite, Vitest) and needs owner approval then.

### The `ci:build` chain

```mermaid
flowchart LR
    A[typecheck: tsc -b] --> B[lint: eslint .]
    B --> C[test: vitest run]
    C --> D[validate:data stub]
    D --> E[build: vite build]
    A -. non-zero exit stops the chain .-> X((stop))
    B -.-> X
    C -.-> X
    D -.-> X
    E -.-> X
```

`npm run typecheck && npm run lint && npm run test && npm run validate:data && npm run build`. The `&&` operator short-circuits on the first non-zero exit in cmd.exe (Windows npm) and in the Bash shell Netlify uses, so Requirement 6.2 holds on both. No `npm-run-all` dependency is added.

### Test architecture

```mermaid
flowchart TD
    subgraph Unit["npm test (Vitest, node environment)"]
        U1[src/App.test.tsx]
    end
    subgraph E2E["npm run test:e2e (Playwright, Chromium)"]
        P1[webServer: vite build then vite preview on 127.0.0.1:4173]
        P2[project mobile 390x844]
        P3[project desktop 1280x800]
        P1 --> P2
        P1 --> P3
    end
    Unit -->|in ci:build| CI[ci:build]
    E2E -->|local only, not in ci:build| Local[local pre-deploy check]
```

## Components and Interfaces

### 1. Node pin (Requirements 2.1, 2.6)

| Place | Value |
|---|---|
| `.nvmrc` | `24` |
| `package.json` `engines.node` | `>=24 <25` |
| `netlify.toml` `[build.environment] NODE_VERSION` | `"24"` |
| `.npmrc` | `engine-strict=true` (decision D5) |

`engine-strict=true` turns the `engines` field from a warning into an install failure, so `npm ci` on Node 22 stops with a clear message instead of producing a lockfile or a result that is later mistaken for verification. The `node --version` check in the validation task stays first and is independent of it.

### 2. `package.json` (Requirements 2.2 to 2.5, 6.1)

```json
{
  "name": "mallwisp",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "engines": { "node": ">=24 <25" },
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "typecheck": "tsc -b",
    "lint": "eslint . --max-warnings 0",
    "test": "vitest run",
    "test:e2e": "playwright test",
    "validate:data": "node scripts/validate-data/index.mjs",
    "generate:graph": "node scripts/generate-graph/index.mjs",
    "bix:cutout": "node scripts/bix-cutout/index.mjs",
    "ci:build": "npm run typecheck && npm run lint && npm run test && npm run validate:data && npm run build"
  },
  "dependencies": { "react": "^19.3.1", "react-dom": "^19.3.1" },
  "devDependencies": {
    "@eslint/js": "^10.0.1",
    "@playwright/test": "^1.65.1",
    "@types/node": "^24.19.4",
    "@types/react": "^19.3.3",
    "@types/react-dom": "^19.3.0",
    "@vitejs/plugin-react": "^6.3.0",
    "eslint": "^10.16.0",
    "eslint-plugin-react-hooks": "^7.1.1",
    "globals": "^17.14.0",
    "typescript": "~6.0.3",
    "typescript-eslint": "^8.74.0",
    "vite": "^8.4.0",
    "vitest": "^5.1.2"
  }
}
```

Design points:

- **`build` is `vite build`, not `tsc -b && vite build`** (decision D6). Typecheck already runs first in `ci:build`, and the Playwright web server builds on every `test:e2e` run, so repeating `tsc` there costs time and adds nothing. Trade-off: a developer who runs `npm run build` alone gets no type check; `docs/setup/getting-started.md` says to run `ci:build` before declaring work done. Alternative: keep `tsc -b &&` in `build` (the Vite template default) and accept the duplicate run.
- **No `postinstall`.** `npm ci` does not download browsers, so Netlify's build does not either. The Playwright browser install is a documented one-time local command.
- **No package from Requirement 2.5.** React Router, Zustand, Zod, Three.js, React Three Fiber, `sharp` and any background-removal library are absent. `@types/node` and `globals` are support packages for the listed tools and are recorded in the Setup_Docs dependency table (Requirement 2.7) with purpose and licence.
- **`eslint-plugin-react-refresh` is not added.** It only guards Fast Refresh export shapes; the one-component-per-file convention in `engineering-practices.md` section 5 covers the same ground.
- The lockfile is generated on Windows. npm can omit optional native packages for other platforms in that case. The verification step checks that `package-lock.json` contains the Linux x64 entries (`@rolldown/binding-linux-x64-gnu`, `lightningcss-linux-x64-gnu`) because Netlify installs on Linux (see Error Handling).

### 3. TypeScript configuration (Requirements 3.1, 4.1, 4.2)

Solution-style `tsconfig.json` with two referenced projects, so browser code and Node code get different `lib` and `types`.

`tsconfig.json`

```json
{
  "files": [],
  "references": [{ "path": "./tsconfig.app.json" }, { "path": "./tsconfig.node.json" }]
}
```

`tsconfig.app.json` (covers `src/`, including tests)

```json
{
  "compilerOptions": {
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.app.tsbuildinfo",
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "types": ["vite/client"],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "erasableSyntaxOnly": true,
    "moduleDetection": "force",
    "skipLibCheck": true,
    "noEmit": true
  },
  "include": ["src"]
}
```

`tsconfig.node.json` (covers config files, `e2e/`)

```json
{
  "compilerOptions": {
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.node.tsbuildinfo",
    "target": "ES2023",
    "lib": ["ES2023"],
    "module": "nodenext",
    "types": ["node"],
    "allowImportingTsExtensions": true,
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "erasableSyntaxOnly": true,
    "moduleDetection": "force",
    "skipLibCheck": true,
    "noEmit": true
  },
  "include": ["vite.config.ts", "vitest.config.ts", "playwright.config.ts", "e2e"]
}
```

Strictness choices:

- `strict` is on for both projects (Requirement 3.1).
- `noUncheckedIndexedAccess` is on from the start. The routing and checkpoint code in I-04 indexes arrays heavily, and retrofitting this flag later touches every file. Cost: occasional explicit `undefined` handling.
- `exactOptionalPropertyTypes` is **off**. It fights with React props and Zod-inferred types for little gain.
- `erasableSyntaxOnly` bans enums and parameter properties, matching `engineering-practices.md` section 5 ("prefer union types to enums") and keeping Node's native type stripping usable later.
- App `target` and `lib` are `ES2022` to stay conservative against the Safari 16 floor in `engineering-practices.md` section 8. Vite's `build.target` does the actual syntax lowering. Raise only with evidence.
- Incremental info is written to `node_modules/.tmp/`, which is already ignored.
- TypeScript 6 changed some defaults (for example `types` no longer auto-includes every `@types/*` package, and `baseUrl` is deprecated). The configs above set `types` explicitly and use no deprecated option. The first `npm run typecheck` is the proof; any TS 6 diagnostic is fixed in the implementation task, not by relaxing strictness.

### 4. Vite, the placeholder app and `index.html` (Requirements 3.2 to 3.8, 8.8)

`vite.config.ts`

```ts
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // No asset is inlined as a data: URI, so the CSP never needs `data:` sources.
  build: { assetsInlineLimit: 0 },
});
```

`index.html` (root): `<!doctype html>`, `<html lang="en">`, `<meta charset>`, viewport meta, `<title>MallWisp</title>`, `<div id="root">`, and one `<script type="module" src="/src/main.tsx">`. No icon link, no inline script, no inline style.

`src/main.tsx` finds `#root`, throws a plain `Error` if it is missing (no non-null assertion, per `engineering-practices.md` section 5), and renders `<App />` inside `StrictMode`.

`src/App.tsx` renders `<main><h1>MallWisp</h1><p>Scaffold placeholder (roadmap I-02a).</p></main>`. It imports no CSS, font, image, router or token, and nothing from `design/`.

Built output: `dist/index.html` references one hashed script under `/assets/`. With `assetsInlineLimit: 0` and no CSS import, the page needs no inline resource. S0b adds CSS and fonts; its spec revisits `build.assetsInlineLimit` and the CSP together.

### 5. ESLint flat config (Requirements 4.3 to 4.5)

`eslint.config.js` (ESM, because `package.json` has `"type": "module"`).

```js
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig([
  globalIgnores([
    'dist', 'coverage', 'playwright-report', 'test-results', 'node_modules',
    '.netlify', '.vite', 'design', 'raw_references',
  ]),
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['scripts/**/*.mjs', 'e2e/**/*.ts', '*.config.{js,ts}'],
    languageOptions: { globals: globals.node },
  },
  { files: ['**/*.{js,mjs}'], extends: [tseslint.configs.disableTypeChecked] },
]);
```

Design points:

- **Typed linting is on** (decision D4). It enables `no-floating-promises` and the `no-unsafe-*` rules, which matter at the AI-output, Zod and localStorage boundaries that `engineering-standards.md` section 5 names. Cost: a few seconds of lint time on a codebase this small. Alternative: the untyped `recommended` preset, with `no-floating-promises` added later. Fallback if the project service fails to find a tsconfig for a file through the solution-style root: switch `projectService: true` to `project: ['./tsconfig.app.json', './tsconfig.node.json']`. Do not weaken rules to get green.
- **`**/*.{js,mjs}` files** (`eslint.config.js`, the three stubs) use `disableTypeChecked` because no tsconfig includes them.
- `--max-warnings 0` makes a warning fail the gate, so `react-hooks/exhaustive-deps` (a warning in the preset) cannot accumulate silently.
- `design` and `raw_references` are ignored by listing them in `globalIgnores`. These are exclusion entries, not references (see Components 12).
- The React plugin is `eslint-plugin-react-hooks` only (decision D2).

### 6. Vitest (Requirements 4.6 to 4.9)

`vitest.config.ts` reuses the Vite config through `mergeConfig`, so the React plugin and JSX handling are shared.

```ts
import { configDefaults, defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'node',
      include: ['src/**/*.test.{ts,tsx}'],
      exclude: [...configDefaults.exclude, 'e2e/**', 'design/**', 'raw_references/**'],
    },
  }),
);
```

- `npm test` is `vitest run`, which runs once and exits non-zero on any failure.
- The environment is `node`. No `jsdom`, `happy-dom` or Testing Library is installed (open item 5 default).
- The one unit test, `src/App.test.tsx`, calls `renderToStaticMarkup(<App />)` from `react-dom/server` and asserts the output contains an `h1` whose text includes "MallWisp". This runs real React rendering and the JSX transform without a DOM library. If `react-dom/server` does not resolve under Vitest's Node conditions, the fallback is a unit test of an exported pure constant; the render-based test stays the preferred choice.
- `include` is an allow-list, so Playwright specs in `e2e/` are never collected even without the explicit `exclude` entries. The entries are kept because Requirement 4.9 names them.
- I-03 and later sprints widen `include` when they add tests under `scripts/` or `data/`.

### 7. Playwright (Requirements 5.1 to 5.7)

`playwright.config.ts`

```ts
import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const BASE_URL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  forbidOnly: !!process.env.CI,
  retries: 0,
  use: { baseURL: BASE_URL, trace: 'retain-on-failure' },
  projects: [
    {
      name: 'mobile',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 3,
      },
    },
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
  ],
  webServer: {
    command: `npm run build && npm run preview -- --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: BASE_URL,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
```

Design points:

- **Chromium only** (open item 6 default). Both projects extend `devices['Desktop Chrome']`; the mobile project overrides the viewport and adds `isMobile` and `hasTouch`. Using a named phone profile such as `iPhone 14` would pull in WebKit, which S0a does not install, and its viewport is not 390 x 844 in every profile, so it is avoided.
- **The server runs the built app** (`vite build` then `vite preview`), not the dev server (decision D7). The smoke test then exercises what ships, including the production bundle's console behaviour. Cost: one build per `test:e2e` run. Alternative: `npm run dev`, faster but tests the unbundled app.
- `127.0.0.1` instead of `localhost` avoids IPv4/IPv6 resolution mismatches on Windows. `--strictPort` makes a busy port fail loudly. `reuseExistingServer: false` guarantees the run tests the build it just made and that the server is stopped afterwards (Requirement 5.2); a stale server on the port fails the run instead of being silently reused.
- Reports and artefacts go only to `playwright-report/` and `test-results/` (Requirement 5.5), both already ignored.
- `e2e/smoke.spec.ts`:

```ts
import { expect, test } from '@playwright/test';

test('placeholder page renders without console errors', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));

  await page.goto('/');

  await expect(page).toHaveTitle(/MallWisp/);
  const heading = page.getByRole('heading', { level: 1 });
  await expect(heading).toBeVisible();
  await expect(heading).toContainText('MallWisp');
  expect(problems).toEqual([]);
});
```

- The listeners attach before `goto`, so load-time errors are caught. Uncaught exceptions (`pageerror`) are counted with console errors.
- One-time browser install: `npx playwright install chromium`. On Linux CI images `--with-deps` would be added; that is not an S0a concern because Playwright is not part of `ci:build`.

### 8. Stub scripts (Requirements 6.4 to 6.10)

Three files, each self-contained and plain Node ESM, no imports, no file writes, implicit exit 0:

| File | First line comment | Output (one `console.log`) |
|---|---|---|
| `scripts/validate-data/index.mjs` | `// STUB: replaced by the real dataset validator in roadmap task I-03.` | `validate:data: not implemented yet. This is a stub awaiting roadmap task I-03. No data was validated.` |
| `scripts/generate-graph/index.mjs` | `// STUB: replaced by the graph generator in roadmap task I-03.` | `generate:graph: not implemented yet. This is a stub awaiting roadmap task I-03. No files were written.` |
| `scripts/bix-cutout/index.mjs` | `// STUB: replaced by the Bix cutout pipeline in roadmap task I-14.` | `bix:cutout: not implemented yet. This is a stub awaiting roadmap task I-14. No files were written.` |

**`.mjs`, not `.ts`** (decision D8). Running TypeScript with plain `node` depends on Node's native type stripping, whose default and warning behaviour changes between Node minors; a one-line stub should not depend on that. The real I-03 and I-14 scripts will be TypeScript and choose their runner in their own specs. Alternative: `.ts` stubs, rejected because the local machine runs Node 22.16 until the owner installs Node 24 and the stubs should behave the same everywhere.

The messages are fixed text, so a later reader of `ci:build` output sees plainly that nothing was validated while the stub exists (Requirement 6.4). `npm run --if-present validate:data` reaches the same stub (Requirement 6.8).

### 9. `netlify.toml` (Requirements 8.1 to 8.10)

```toml
# Netlify configuration. No secrets, tokens or site identifiers belong in this file.

[build]
  command = "npm run ci:build"
  publish = "dist"

[build.environment]
  NODE_VERSION = "24"

[functions]
  directory = "netlify/functions"

# Single-page app: unknown paths serve index.html. Existing files (assets) still win.
[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

# Security headers for every path served from the static store.
# Netlify does not apply these to function responses; future functions must set their own.
#
# The Content-Security-Policy is deliberately strict. Expected later widening:
#   S0b (fonts, CSS)    : none expected; fonts and CSS are same-origin files ('self').
#   Map (I-05)          : may need `worker-src 'self' blob:` and `img-src 'self' blob:`.
#   AI endpoints (I-06) : none expected while the function is same-origin ('self').
# Never add 'unsafe-eval'. Avoid 'unsafe-inline'; if a library needs it, record a decision first.
[[headers]]
  for = "/*"
  [headers.values]
    Content-Security-Policy = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'"
    X-Content-Type-Options = "nosniff"
    Referrer-Policy = "strict-origin-when-cross-origin"
    X-Frame-Options = "DENY"
```

**Functions directory (Requirement 8.10).** Netlify's documentation (`/build/functions/configuration`, "Directory"; `/build/configure-builds/file-based-configuration`, "Functions") describes `netlify/functions` as the default location and `[functions] directory` as optional configuration. It does not state that the directory must exist. The documentation search did not settle the point either. So it was tested: a throwaway folder outside the workspace with a `netlify.toml` that sets `[functions] directory = "netlify/functions"` and no such directory, built with `netlify-cli build --offline` (the same `@netlify/build` engine, version 37.8.0). Result: the build completed with exit status 0, and the "Functions bundling" step printed the notice "The Netlify Functions setting targets a non-existing directory: netlify\functions". The temporary folder was deleted.

Conclusion: **the directory is not required, so S0a does not create it** (Requirement 8.10's condition is not met, and 7.3 excludes it). The notice is expected in build logs until I-06. This test used the CLI, not Netlify's hosted build; the first real deploy preview (I-16) confirms it. If the hosted build ever fails on the missing directory, the fix is to remove the `[functions]` block until I-06, not to add a placeholder file.

**CSP reasoning (Requirements 8.4, 8.5, 8.8).**

| Directive | Value | Why |
|---|---|---|
| `default-src` | `'none'` | Anything not listed is blocked |
| `script-src` | `'self'` | The hashed module script from `/assets/`; no `unsafe-eval`, no inline |
| `style-src` | `'self'` | Same-origin CSS files from S0b; no inline style |
| `img-src` | `'self'` | Same-origin images; `data:` is not needed because `assetsInlineLimit` is 0 |
| `font-src` | `'self'` | Self-hosted fonts (S0b) |
| `connect-src` | `'self'` | Same-origin function calls (I-06) |
| `base-uri`, `form-action` | `'self'` | Blocks base-tag and form redirection |
| `frame-ancestors` | `'none'` | Frame protection in the CSP |
| `object-src` | `'none'` | No plugins |
| `X-Frame-Options` | `DENY` | Frame protection for browsers that read only the header |

`style-src`, `img-src`, `font-src` and `connect-src` are not used by the placeholder page itself. They name only `'self'`, so they allow no origin other than the site's own, which is the origin the placeholder already loads from. They are included so S0b and I-06 need no CSP edit for same-origin files (decision D9, with the minimal alternative below). Header delivery cannot be proven by `vite preview`; it is checked at deployment readiness (I-16), as the Setup_Docs state (Requirement 8.9).

### 10. `.env.example` (Requirements 9.1 to 9.6)

All values are empty. No real value, no credential.

```bash
# MallWisp environment example. Copy to .env for local use; .env is git-ignored.
# Never put a real secret in this file. No secret uses the VITE_ prefix:
# anything prefixed VITE_ is bundled into client code and is public.
# Nothing in the app reads these yet; the Zod-validated environment module arrives with I-06.

# Primary AI provider. Allowed values: gemini | gateway | local | scripted
AI_PROVIDER=
# Model name for the primary provider (chosen in the I-06 spec)
AI_MODEL=

# SECRET. Own Gemini key. Leave empty here; set it in .env or in Netlify environment variables.
MALLWISP_GEMINI_API_KEY=

# OpenAI-compatible local endpoint for development (for example an Ollama URL)
LOCAL_AI_BASE_URL=

# AI endpoint rate limiting (variable names are a PROPOSAL from the S0a design, to be
# confirmed in the I-06 spec; blank means the built-in default chosen in I-06)
AI_RATE_LIMIT_MAX_REQUESTS=
AI_RATE_LIMIT_WINDOW_SECONDS=

# NETLIFY_AI_GATEWAY_KEY and NETLIFY_AI_GATEWAY_URL are injected by Netlify.
# Do not set them here or in .env.
```

The two rate-limit names are proposals, not approved names (decision D3). They describe a fixed window: a maximum request count per window length in seconds. The steering files name the setting but not its variables. `deployment.md` section 5 says Netlify's own rate-limiting rules are the main protection and that in-function counters are only a soft extra limit, which these variables would configure.

### 11. Setup documentation and planning documents (Requirements 10.1 to 10.9)

`docs/setup/getting-started.md` is one file (no `README.md` in S0a). Sections:

1. Prerequisites: Node 24, npm; how to check with `node --version`; note that `.npmrc` enforces the engine range.
2. Install: `npm ci`; one-time `npx playwright install chromium`.
3. Commands: `dev`, `build`, `preview`, `typecheck`, `lint`, `test`, `test:e2e`, `ci:build`.
4. Script table with status (implemented or stub) and the task that replaces each stub: `validate:data` and `generate:graph` by I-03, `bix:cutout` by I-14. States that I-03 must replace the `validate:data` stub with the real validator, because `ci:build` passes while the stub exists and the `validate-dataset-on-change` hook runs `npm run --if-present validate:data`.
5. Layout: `src/` (app source and co-located `*.test.tsx`), `e2e/` (Playwright), `scripts/` (stubs), `design/` (not part of the build).
6. Environment variables: the `.env.example` list, the statement that no code reads them yet, and the deferral of the Zod environment module to I-06.
7. Netlify: what `netlify.toml` does, that headers are not verified locally (`vite preview` does not apply them), that the functions directory does not exist yet and the build notice is expected, and that header delivery is checked at I-16.
8. Dependencies: the table required by Requirement 2.7 for packages beyond the named set (`@types/node`, `globals`, `@eslint/js`, `eslint-plugin-react-hooks`, type packages), with purpose and licence (licences read from `package.json` of each installed package at implementation time, not assumed).

The text makes no claim beyond what S0a implements and verifies.

Other documents:

- `docs/roadmap.md`: at validation, tick I-02a and set status Verified; I-02b, I-02c and I-02 stay unticked. The sprint table already lists S0a, S0b, S0c and I-14 (Requirement 10.5 is already met; the implementation re-checks it).
- `docs/kiro-setup-overview.txt` line 220: replace "Planned, not yet created: app code and data/ (I-02 onward)." with a statement of what S0a created (scaffold, tooling, stubs, `netlify.toml`, `.env.example`, `docs/setup/`) and that `src/` product code and `data/` are still planned.
- The `update-task-checkbox` hook acts on the spec's final "Validate sprint and update roadmap" task and the `Roadmap: I-02a` header, so it cannot tick the parent I-02 (Requirements 10.7, 10.8).

### 12. `design/` reference check (Requirements 3.8, 3.9)

Command (PowerShell or Bash with ripgrep or `git grep`): search for `design/` in `src/`, `index.html`, `vite.config.ts`, `vitest.config.ts`, `playwright.config.ts`. Expected result: the only matches are the `design/**` entry in the `exclude` array of `vitest.config.ts`. `eslint.config.js` is outside the Requirement 3.9 file list and holds the `design` ignore entry.

Interpretation (decision D10, approved by the owner): Requirement 4.9 requires the Vitest configuration to exclude `design/`, and Requirement 3.9 requires a search of that same file to find "no path that points into the `design/` directory". An exclusion entry does not point into `design/`; it keeps it out. Requirement 3.9 now says so in its text. The verification therefore reports every match and classifies it: an entry in an `exclude` or `globalIgnores` array is allowed, any import, link, `include`, `root`, `alias` or `testDir` is a failure. The explicit `design/**` entry stays in `vitest.config.ts`.

### 13. `.gitignore` verification (Requirement 1)

The existing `.gitignore` already contains `node_modules/`, `dist/`, `coverage/`, `playwright-report/`, `test-results/`, `.vite/`, `.netlify/`, `.env`, `.env.*` and `!.env.example`. Tested on 30 November 2026 with `git check-ignore`:

| Path given | Result |
|---|---|
| `dist/`, `node_modules/`, `coverage/`, `playwright-report/`, `test-results/` | ignored (exit 0) |
| `.env`, `.env.local` | ignored (exit 0) |
| `.env.example`, `.nvmrc`, `package-lock.json` (quiet mode) | not ignored (exit 1) |
| `dist`, `node_modules` **without** a trailing slash, while the directory does not exist | exit 1, wrongly looks "not ignored" |

So the verification command uses `git check-ignore -q -- <path>` with a **trailing slash for directory patterns** and reads the exit code (0 = ignored, 1 = not ignored). Without `-q`, `-v` also exits 0 for a negated pattern match, which would misreport `.env.example`. Expected outcome: no `.gitignore` edit is needed. If any listed path reports "not ignored", append only the missing pattern (Requirement 1.2). The git remote (`origin`) and branches are not touched; S0a runs no `git push`, `git remote` change or Netlify command (Requirement 1.5).

### 14. Decision record `docs/decisions/0010-split-i-02-into-sub-entries.md` (Requirement 10.9)

Numbering follows the folder (0001 to 0009 exist; next is 0010). Format follows `documentation-governance.md` section 6 and the style of records 0007 and 0009: a title line, then date, status and approver, then the sections below.

- **Title:** `0010 - Split roadmap task I-02 into sub-entries I-02a, I-02b, I-02c`
- **Date:** 30 November 2026. **Status:** Accepted (owner), set when the owner confirms the record. **Approved by:** the owner, in the S0a requirements update.
- **Context and problem:** I-02 bundles repository setup, tooling, tokens, fonts, shared components, app shell, router, journey state machine and persistence. One native spec for all of it would be too large to review and verify as one deliverable.
- **Options considered:** (1) keep I-02 as one sprint; (2) split into lettered sub-entries I-02a, I-02b, I-02c under the unchanged parent I-02; (3) renumber the roadmap with new top-level IDs.
- **Decision:** option 2. Sprints S0a (`s0a-scaffold-tooling`), S0b (`s0b-tokens-shell`), S0c (`s0c-router-journey`). Each spec's `Roadmap:` header lists only its own sub-ID. The parent I-02 is ticked by hand only after all three are ticked. Task IDs are never renumbered (`project-planning.md` section 7).
- **Reasoning and trade-offs:** each deliverable is independently testable and keeps the app demonstrable. Cost: a manual step to tick the parent, and the S0c spec must carry a reminder for it. Other tasks that depend on I-02 (I-03, I-06, I-13, I-14) keep their dependency on the parent.
- **Consequences:** the `update-task-checkbox` hook never ticks I-02; `docs/roadmap.md` shows sub-entries; I-14 stays a separate task and sprint.
- **Updated:** `docs/roadmap.md`, `.kiro/specs/s0a-scaffold-tooling/requirements.md`.

## Data Models

S0a defines no application data model, schema, fixture or dataset. The only structured artefacts are configuration files:

| Artefact | Shape | Owner of the contract |
|---|---|---|
| `package.json` | npm manifest, scripts table above | npm |
| `tsconfig*.json` | TypeScript project references | TypeScript |
| `netlify.toml` | build, functions, redirects, headers | Netlify |
| `.env.example` | `NAME=` lines with comments | `ai-and-data-integrity.md` section 8, plus the two proposed rate-limit names |
| Verification_Report | Markdown table: command, Node version, exit status, notes | Testing Strategy, "Verification approach" |

The Verification_Report is written during the validation task to `docs/testing/s0a-verification.md` (the folder is created when there is content, per `documentation-governance.md`). It records each command, its exit status, the Node version and the `git check-ignore` and `design/` search results, and states a result as passed only if the command ran in the same session and exited 0 (Requirement 12.5).

## Error Handling

| Situation | Handling | Requirement |
|---|---|---|
| `node --version` reports a major other than 24 | The validation task stops before any other command, records the version and does not mark the sprint verified. `.npmrc` `engine-strict=true` additionally makes `npm ci` fail on a wrong Node major | 2.6, 12.6, 12.7 |
| Playwright browsers not installed | Playwright fails with its own "executable doesn't exist" error; the Setup_Docs name `npx playwright install chromium` as the fix | 5.6 |
| Port 4173 already in use | `--strictPort` and `reuseExistingServer: false` make the run fail instead of testing a stale server. Free the port and re-run | 5.2 |
| Any step of `ci:build` fails | `&&` stops the chain at the first non-zero exit, so a failed typecheck never reaches `build` | 6.2 |
| ESLint cannot find a tsconfig for a TypeScript file | Fix the `include` list of the tsconfig that should own the file. If the solution-style root defeats the project service, use the `project` array fallback in Components 5 | 4.3 |
| `npm ci` or `npm install` reports `ERESOLVE` | Do not use `--legacy-peer-deps` or `overrides` to force it. Change the version choice (this is how TypeScript 7 and `eslint-plugin-react` were ruled out) | 2.3, 2.4 |
| Lockfile made on Windows lacks Linux native packages | The verification greps `package-lock.json` for `@rolldown/binding-linux-x64-gnu` and `lightningcss-linux-x64-gnu`. If absent, regenerate the lockfile (delete `node_modules` and `package-lock.json`, run `npm install` again) and re-check, before the first Netlify build | 2.2, 8.1 |
| `git check-ignore` on a not-yet-existing directory without a trailing slash | Use trailing slashes and read the exit code (tested above) | 1.3, 1.4 |
| Netlify build notice about a non-existing functions directory | Expected and harmless (tested with the CLI); resolved by I-06. Not suppressed with a placeholder file | 8.10 |
| CSP blocks something once styles, fonts or the map arrive | Each later spec adds the narrowest directive and records why. The comment in `netlify.toml` lists the expected ones | 8.6 |
| Local header behaviour differs from deployed | Stated in the Setup_Docs; verified in I-16 | 8.9 |
| A stub makes `ci:build` pass while validating nothing | Stub output says so in plain words; the Setup_Docs and roadmap require I-03 to replace it | 6.4, 6.11 |
| `src/main.tsx` cannot find `#root` | Throws a plain `Error` with a clear message instead of a non-null assertion | 3.5 |
| Implementation step needs an out-of-scope item | Stop and ask the owner | 11.2 |

## Testing Strategy

Property-based testing does not apply, so this design has no Correctness Properties section and the prework analysis was not run. S0a contains configuration, build tooling and a static placeholder page. There is no pure function with a meaningful "for all inputs" statement; the only logic is one placeholder component and three one-line scripts. The tests below are example-based and deliberately few.

| Level | What | Where | Runs in |
|---|---|---|---|
| Unit | `App` renders an `h1` containing "MallWisp" | `src/App.test.tsx` | `npm test`, `ci:build` |
| Smoke (end to end) | Page title contains "MallWisp"; `h1` visible; no console error or page error; at 390 x 844 and 1280 wide | `e2e/smoke.spec.ts` | `npm run test:e2e`, local only |
| Static checks | `tsc -b`, ESLint with `--max-warnings 0` | `ci:build` | `ci:build` |
| Script checks | Each stub exits 0 and prints its message | Verification run | validation task |
| Configuration checks | `git check-ignore`, `design/` search, `dist/index.html` inline check, lockfile Linux entries | Verification run | validation task |

**Negative checks** (confirm the gates can fail, then revert): introduce one deliberate type error and confirm `npm run typecheck` exits non-zero (Requirement 4.2); one deliberate lint error and confirm `npm run lint` exits non-zero (4.4); one failing assertion and confirm `npm test` exits non-zero (4.7); break the smoke assertion and confirm `npm run test:e2e` exits non-zero (5.4). Each is reverted before the final run, and the Verification_Report notes that they were done.

**`dist/index.html` inline check (Requirement 8.8):** after `npm run build`, search `dist/index.html` for `<script` tags without a `src` attribute, `<style` tags and `style=` attributes. Expected: none.

### Verification approach

All verification runs on Node 24 only. Order matters and is the order of the validation task:

1. `node --version`. If the major is not 24, stop and record it (Requirements 2.6, 12.6).
2. `npm ci` (Requirement 2.3).
3. `npm run ci:build` (Requirements 6.3, 12.1).
4. `npx playwright install chromium` (one-time), then `npm run test:e2e` (Requirements 5.2, 12.1).
5. `npm run --if-present validate:data`, `npm run generate:graph`, `npm run bix:cutout`: each exits 0 and prints its stub message; no files are written (check `git status`).
6. The negative checks above.
7. `git check-ignore -q` set, the `design/` search and the `dist/index.html` inline check, and the lockfile Linux-entry check.
8. Write `docs/testing/s0a-verification.md` with every command, exit status and Node version; tick I-02a in `docs/roadmap.md` only if everything ran and passed.

A command that was not run is reported as not run, never as passed (Requirements 12.4, 12.5).

## Requirements Traceability

| Requirement | Design section |
|---|---|
| 1 Repository ignore list | Components 13 |
| 2.1 Node pin | Components 1 |
| 2.2 Private manifest, lockfile | Components 2; Error Handling (lockfile) |
| 2.3 `npm ci` | Components 2; Verification approach step 2 |
| 2.4, 2.5 Dependency set | Version research; Components 2 |
| 2.6 `node --version` first | Components 1; Verification approach step 1 |
| 2.7 Extra dependencies recorded | Components 2, 11 |
| 3.1 Strict TypeScript | Components 3 |
| 3.2 to 3.4 build, dev, preview | Components 2, 4 |
| 3.5 to 3.7 Placeholder page | Components 4 |
| 3.8, 3.9 No `design/` references | Components 12 |
| 4.1, 4.2 Typecheck | Components 3; negative checks |
| 4.3 to 4.5 Lint | Components 5 |
| 4.6 to 4.9 Unit tests | Components 6 |
| 5.1 to 5.7 Playwright | Components 7 |
| 6.1, 6.2, 6.3 Scripts and `ci:build` | Components 2; Architecture (`ci:build` chain) |
| 6.4 to 6.10 Stubs | Components 8 |
| 6.11 I-03 must replace `validate:data` | Components 11 |
| 7 Folder skeleton, aliases | Architecture (layout, aliases dropped) |
| 8.1 to 8.7 Netlify config | Components 9 |
| 8.8 No inline script or style | Components 4, 9; inline check |
| 8.9 Header delivery not verified locally | Components 9, 11 |
| 8.10 Functions directory | Components 9 |
| 9 Environment example | Components 10 |
| 10.1 to 10.3 Setup_Docs | Components 11 |
| 10.4 to 10.8 Roadmap, overview, hook | Components 11 |
| 10.9 Decision record | Components 14 |
| 11 Scope boundary | Architecture (layout); Error Handling |
| 12 Verification and honest reporting | Data Models (Verification_Report); Verification approach |

## Open Decisions for the Owner

**Status: all of D1 to D12 are approved by the owner.** D1 to D3 and D10 were approved explicitly (TypeScript `~6.0.3`; ESLint 10 with `eslint-plugin-react-hooks` only; rate-limit variables `AI_RATE_LIMIT_MAX_REQUESTS` and `AI_RATE_LIMIT_WINDOW_SECONDS`, blank in `.env.example`; explicit Vitest `design/**` exclude kept, with an exclusion entry read as not a reference to `design/`). D4 to D9, D11 and D12 are approved at the recommended defaults. The "Blocking" column below is historical.

| # | Decision | Recommendation | Alternative | Blocking |
|---|---|---|---|---|
| D1 | TypeScript version | **`~6.0.3`**. `typescript-eslint` 8.74.0 forbids TypeScript 6.1 and above, and 7.0.2 is the newest release | TypeScript 7.0.2 with `overrides` forcing the peer, or replace typed ESLint. Not recommended: unsupported combination, likely breakage of typed lint rules | Yes |
| D2 | ESLint major and React lint plugin | **ESLint 10 with `eslint-plugin-react-hooks` only.** `eslint-plugin-react` 7.37.5 declares support up to ESLint 9.7; hooks rules are the valuable part with the automatic JSX runtime and TypeScript | ESLint 9.x plus `eslint-plugin-react` for its JSX rules, giving up ESLint 10 | Yes |
| D3 | Rate-limit variable names | **`AI_RATE_LIMIT_MAX_REQUESTS` and `AI_RATE_LIMIT_WINDOW_SECONDS`**, both blank. These are proposals; I-06 may rename them | One combined variable such as `AI_RATE_LIMIT=20/60` (needs parsing code) | Yes (Requirement 9.1 needs names) |
| D4 | Typed ESLint | **On** (`recommendedTypeChecked`) | Untyped `recommended`, add typed rules later | No |
| D5 | `.npmrc` with `engine-strict=true` | **Yes**. Fails `npm ci` on a wrong Node major. It also blocks other contributors on Node 22 or 26 | No `.npmrc`; rely on the `node --version` check alone | No |
| D6 | `build` script | **`vite build`** (typecheck is its own gate) | `tsc -b && vite build` with a duplicate typecheck in `ci:build` | No |
| D7 | Playwright web server | **Built app via `vite preview`** | `vite` dev server (faster, tests the unbundled app) | No |
| D8 | Stub script format | **`.mjs`** | `.ts` run with native type stripping | No |
| D9 | CSP scope | **Same-origin directives for style, image, font and connect now** (all `'self'`), so S0b and I-06 need no CSP edit | Minimal CSP with `default-src 'none'` and `script-src 'self'` only, widened per sprint. This reads Requirement 8.5 most literally | No |
| D10 | `design/` search and the Vitest exclusion | **Exclusion entries are not references** (Components 12) | Drop the explicit `design/**` exclude and rely on the `include` allow-list, so the search finds zero matches | No |
| D11 | Decision record 0010 | Approve the content in Components 14 | Edit wording | No |
| D12 | No path alias | **Relative imports only** | `@/` alias configured in tsconfig, Vite, Vitest | No |

Also reported for information, no decision needed: the Netlify CLI test showed a missing `netlify/functions` directory does not fail the build (Components 9); Netlify now documents a 60-second synchronous function limit, which `deployment.md` section 13 still lists as unverified (for I-16); the local machine is on Node 22.16.0 until Node 24 is installed.
