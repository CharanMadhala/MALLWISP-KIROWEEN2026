# S4a Verification Report

Sprint S4a (`s4a-ai-adapter`), roadmap **I-06** only. Mode: Initial.

**Result in one line: I-06 is verified on fixtures only, and no live provider was ever called.** The real taxonomy (`categories.json`, I-03, sprint S1) does not exist, so the schemas have been tested against two small test taxonomies only. The I-06 checkbox in `docs/roadmap.md` stays unticked and its status reads "In review: verified on fixtures only, real-taxonomy check waits for S1 (I-03)".

**Environment.** Linux sandbox. Node **v24.22.1** (nvm). `node --version` was run first and reported major 24. No API key was set, no model was downloaded or run, and no AI network call was made by any test or command.

## 1. Commands

| Command | Node | Exit | Notes |
|---|---|---|---|
| `node --version` | v24.22.1 | 0 | Major 24 |
| `npm ci` | v24.22.1 | 0 | |
| `npm run ci:build` | v24.22.1 | 0 | typecheck (includes `netlify/*.mts` through `tsconfig.node.json`), lint (max-warnings 0), Vitest 53 files and 486 tests passed, `validate:data` (still the I-03 stub, validated nothing), `vite build` (JavaScript 415.81 kB, 129.39 kB gzip, unchanged: `src/server` is not in the browser bundle) |
| `npm run test:e2e` | v24.22.1 | 0 | 122 passed, 2 skipped (the same two as S0c and S2), `mobile` and `desktop` projects. S4a adds no e2e test and no screen uses the AI layer yet, so this shows only that nothing in the app broke |
| `npx vitest run src/server` | v24.22.1 | 0 | 133 tests in 13 files (the S4a tests) |
| `npm audit` | v24.22.1 | 0 | 0 vulnerabilities |

S4a adds no dependency (`zod` and `fast-check` were already installed).

## 2. Results per requirement (fixtures and fake `fetch` only)

| Requirement | Result | Evidence |
|---|---|---|
| 1 Adapter interface | Pass | `generate.test.ts`: typed `{ ok, data, meta }` or `{ ok: false, error }`; `meta` has provider, model, attempts, duration, `fallbackUsed`; all six error codes exist in `types.ts` |
| 2 Providers | Pass on fake fetch | `providers/providers.test.ts`: Gemini, Gateway, local (success, 429, 500, network error, 401, timeout, malformed JSON, wrong shape, empty string, caller abort, key only in a header); scripted answers the demo prompt and three more recorded examples, deterministic. `env.test.ts`: missing, unknown or incomplete provider fails closed to scripted with one log line and no values |
| 3 Failover, timeout, retries | Pass | `generate.test.ts`, `retry.test.ts`: order primary, Gateway, scripted; Gateway skipped without variables; 1 call plus 2 retries; 1 retry for invalid output; none for config or blocked; scripted never retried; backoff 250 ms doubling plus jitter, capped at 2 s; timeout at exactly `timeoutMs` with fake timers |
| 4 Schemas from the taxonomy | Pass on fixtures | `schemas.test.ts`: two taxonomies; unknown category, subcategory, attribute key and value rejected; location ID outside the candidate set rejected; empty candidate set throws; JSON-schema form contains only the taxonomy's categories |
| 5 Output validation | Pass | Output is parsed and validated, never repaired; `handlers.test.ts`: prompt injection text cannot add a category; clarification limit of 2 per item counted by the handler |
| 6 Prompts | Pass | `prompts/prompts.test.ts`: version constants, delimited data block, delimiter tags removed from user text, taxonomy-only categories, recorded examples in `prompts/fixtures/recorded-examples.json` |
| 7 Handlers, limits, input safety | Pass | `handlers.test.ts`: method, bad JSON, bad shape, unknown field, text over 1000 characters, body over 8 KB (declared and streamed, stream cancelled), control characters stripped, rate limit with `retry-after`, simultaneous requests share one budget slot, client abort, no key, user text or session ID in any log line; `rate-limit.test.ts` |
| 8 Budget | Pass | `budget.test.ts`: 1 extraction, 2 clarifications per item, 1 location call per attempt, refund on failure; over budget returns `rate_limited` |
| 9 Tests | Pass | No test uses the real network: the global `fetch` is stubbed to throw in provider, chain and handler tests, and `boundaries.test.ts` fails if a server test uses `fetch` or a network module |
| 9.3 Property test | Pass | `schemas.property.test.ts`: 300 runs of `fast-check` over generated taxonomies and candidate items (some deliberately wrong). Every accepted item uses an allowed category, subcategory, attribute key and value. Both outcomes occurred, so it is not vacuous |
| 10 Configuration and docs | Pass | `.env.example` has blank values only (a test checks it); `docs/api/ai-endpoints.md`, `docs/architecture/ai.md`, decision 0014, `docs/setup/getting-started.md`. `netlify.toml` unchanged, nothing pushed or deployed |
| Boundaries | Pass | `src/domain`, `src/app`, `src/ui` and `src/gallery` never import `src/server`; `src/server` imports no React, router, store, Netlify or Google package |

## 3. Revert checks (task 4.2)

Each mutation was applied, `npx vitest run src/server` was run, and the file was restored with `git checkout` (tree clean afterwards). The suite had 133 tests.

| Code reverted | Result |
|---|---|
| Category enum check removed (`category` accepts any string) | 27 tests failed |
| Retry bound raised by 5 | 7 tests failed |
| Log allow-list admits `apiKey` | 1 test failed |
| Gemini key moved into the URL | 2 tests failed |
| Failover order changed (scripted first) | 8 tests failed |

## 4. Changes outside `src/server`

- `tsconfig.node.json`: `include` gained `netlify`. Under `module: nodenext` the wrappers failed with TS2835 (relative imports need file extensions), so the file now uses `module: ESNext` with `moduleResolution: bundler`, as `tsconfig.app.json` does. `typecheck` passes for `vite.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `e2e` and the three wrappers.
- `.env.example`: proposal wording removed, defaults documented, `AI_TIMEOUT_MS` added.
- `data/fixtures/valid/taxonomy-mini.json`, `taxonomy-alt.json`: test taxonomies (fixture data only).

## 5. Not yet done (waits for S1 / I-03)

- A schema test against the real `categories.json`. The extraction schema is built from any taxonomy, but only the two fixtures have been used.
- The recorded scripted answers against the real catalogue. Their categories (`footwear.running-shoes`, `apparel.formal-shirts`, `gifts.birthday`) match the fixture and must be re-checked against the real taxonomy.
- The deployed extract endpoint has no taxonomy, so it answers `config` until the wrapper loads `categories.json`.

## 6. Not checked at all (owner or later sprint)

No live provider was called. Unverified: the Gemini model name and `responseJsonSchema` handling, the Gateway request shape, Ollama behaviour with a 3B to 4B model, the Netlify function timeout, the credit quota, Netlify rate-limiting availability (I-16), the client IP header in production, latency from India. The Netlify wrappers were type-checked but never built or run by Netlify. See decision 0014.
