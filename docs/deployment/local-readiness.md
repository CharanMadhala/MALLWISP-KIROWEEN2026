# Local deployment readiness (I-16a)

Audience: the owner and the next contributor. Status: **local checks done in sprint S10. Nothing has been deployed.** The Netlify account steps (I-16b) are the owner's. Rules: `.kiro/steering/deployment.md`.

No Netlify command that needs an account was run: not `login`, `link`, `init` or `deploy`. The Netlify CLI (27.22.0) was installed outside the repository (not in `package.json`) and run offline with no auth token and no site id. Logs are in `.agents/s10-logs/netlify-*.log` (the helper scripts are saved there as `netlify-run-checks.sh.txt` and `netlify-csp-journey.mjs.txt`).

## 1. Local results

| Check | How | Result |
|---|---|---|
| Build as Netlify runs it | `netlify build --offline` (runs `npm run ci:build`, then bundles functions), `AI_PROVIDER=scripted` | **Pass.** typecheck, lint, tests, data validation and `vite build` passed; functions bundled: `extract.mts`, `health.mts`, `location.mts`. Log: `netlify-build.log` |
| Served build | `netlify serve --offline --port 8888` (local emulation of the Netlify edge and functions) | **Pass.** Serves `dist/` and the three functions |
| Security headers | `curl -I` on `/`, `/route` and an asset | **Pass.** `Content-Security-Policy` (the strict one in `netlify.toml`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY` on every response. Log: `netlify-curl.log` |
| SPA redirect | `GET /route` and `GET /nope/deep/link` | **Pass.** Both answer 200 with `index.html` (root element present). A real asset file is served as itself, not rewritten |
| Health function | `GET /.netlify/functions/health` | **Pass.** `{"ok":true,"data":{"status":"ok","provider":"scripted","failedClosed":false,"taxonomyLoaded":true}}` |
| Extract function | `POST` with the fixed demo prompt, scripted provider | **Pass.** 200 with three items (running shoes, formal shirt, birthday gift), `provider: scripted`. A GET answers 405 with `Allow: POST`. A prompt with no recorded answer answers 503 `unavailable` |
| Location function | `POST` with the scripted provider | **Pass for the guards.** An id outside the dataset answers 400 `A candidate is not a known landmark or store`. With a valid id but a request the scripted provider has no recorded answer for, the answer is rejected as 502 `invalid_output` (the validation did its job; there is no live model to ask) |
| Real browser, journey through the served build | Headless Chromium (software WebGL) on 390 x 844: Welcome, Assistant, List (real scripted function), Discovery, Start, Planning, Route, Navigation | **Pass: 0 CSP violations.** Fonts, Bix WebP sprites, the 3D map canvas and its Bix marker all loaded under the production CSP. No failed requests and no HTTP errors. Two console warnings only (React Router `HydrateFallback` notice, Three.js `Clock` deprecation), neither is a CSP issue. Screenshot: `netlify-navigate.png`. Log: `netlify-browser.log` |
| `netlify.toml` change | n/a | **None needed.** No CSP widening was required: the map uses no worker or blob URL in this build |

Limits of these results:

- `netlify serve` is the CLI's local emulation. It is **not** Netlify's production edge, so header delivery, redirect order and function behaviour on the real platform are unverified until a preview deploy.
- Locally the emulator also added the page security headers to function responses. `netlify.toml` states that Netlify does not do this in production. Do not rely on either; the function wrappers set their own headers where needed. Check on the preview deploy.
- The journey ran in one browser (Chromium) with software rendering. Frame rate on a phone is not measured.
- No live AI was called. `AI_PROVIDER=scripted` was set and no key existed in the environment.

## 2. Environment variables

Read from `.env.example` and `src/server/ai/env.ts` (validated with Zod; blank means "use the default"). All AI variables are **server only**. Never prefix a secret with `VITE_`: anything with that prefix is bundled into the client and becomes public. The names are listed in `.env.example`; set the values in the Netlify UI (Site configuration, Environment variables) and in a local `.env` (git-ignored).

| Variable | Secret | Default | Meaning |
|---|---|---|---|
| `AI_PROVIDER` | no | scripted (fails closed) | `gemini`, `gateway`, `local` or `scripted`. A missing, unknown or incomplete value selects the scripted demo provider and logs one line without values |
| `AI_MODEL` | no | none | Model name of the primary provider. Required for `gemini` and `local` |
| `AI_GATEWAY_MODEL` | no | `AI_MODEL` when the gateway is primary | Model for the Netlify AI Gateway when it is the fallback |
| `MALLWISP_GEMINI_API_KEY` | **yes** | none | Own Gemini key. Custom name on purpose, because the Gateway injects `GEMINI_API_KEY` by itself |
| `LOCAL_AI_BASE_URL` | no | none | OpenAI-compatible local endpoint for development (for example Ollama) |
| `AI_RATE_LIMIT_MAX_REQUESTS` | no | 20 (range 1 to 1000) | Requests allowed per window per client |
| `AI_RATE_LIMIT_WINDOW_SECONDS` | no | 60 (range 1 to 3600) | Window length. In memory, per function instance: a soft limit only |
| `AI_TIMEOUT_MS` | no | 8000 (range 500 to 25000) | Timeout of one provider call |
| `AI_TOTAL_TIMEOUT_MS` | no | 20000 (range 1000 to 60000) | Deadline for a request across retries and failover; after it only the scripted provider is tried |
| `NETLIFY_AI_GATEWAY_KEY`, `NETLIFY_AI_GATEWAY_URL` | injected | none | Set by Netlify. Do not set by hand. The Gateway needs at least one production deploy before it works |
| `NODE_VERSION` | no | `24` in `netlify.toml` | Build Node version |

Failover order at runtime: primary provider, then the Netlify AI Gateway (only if its variables exist), then the scripted demo. The UI says when a fallback was used. With nothing set, the app runs fully on the scripted demo.

## 3. Readiness checklist (`deployment.md` section 12)

| Item | State |
|---|---|
| Production build completes | Done locally (`netlify build --offline`, `npm run ci:build`) |
| Required environment variables documented | Done (section 2 and `.env.example`) |
| Backend endpoints work in the deployed environment | **Open.** Works in the local emulator only (I-16b) |
| Secrets not in the bundle or Git | Not found by inspection: no key in `.env.example`, no `VITE_` secret. Recheck on the deployed bundle (I-16b) |
| Critical journeys work in the deployed app | **Open.** Verified on a local served build only |
| Responsive layouts and static assets load | Done locally (mobile, tablet and desktop e2e; assets loaded in the served build) |
| Error handling and security checks pass | Headers and CSP verified locally (section 1); production delivery open |
| AI fallback works | Done locally (scripted provider; the demo journey passes with no AI) |
| Known limitations documented | Section 4 below |
| Deployment approved by the owner | **No.** Deployment is blocked on the owner |

## 4. Unverified Netlify facts

These are not confirmed and must not be claimed until checked on a real site (roadmap I-16b):

1. **Synchronous function timeout.** Not verified. The client uses an 8 s provider timeout and a 20 s total deadline (`AI_TIMEOUT_MS`, `AI_TOTAL_TIMEOUT_MS`) until it is known.
2. **Free credit quota** of the account and whether the compute meter (GB-hours) is a risk. Not verified.
3. **Rate-limit rules** (Netlify's own) on the owner's plan. Not verified. The in-function counter is per instance and only a soft limit.
4. **Client IP header.** `src/server/handlers/respond.ts` keys the limiter on `x-nf-client-connection-ip`, then `x-forwarded-for`, then a shared `unknown` key. Whether Netlify sends the first on production is not verified; if neither header is present every user shares one bucket.
5. **Latency from India.** The default function region is Ohio (`cmh`). No measurement was made. Do not claim a performance level.
6. **Node 24 function runtime.** The build pins Node 24; the runtime that runs the functions should be confirmed in the deploy log.
7. **Security headers on function responses** (see the limit in section 1).
8. **AI Gateway.** Needs a production deploy before it works; credit-based; the Free plan limit is stated as 90 credits per minute across the team. Unverified here.

## 5. I-16b: steps for the owner

Do these in order. Nothing here was done by an agent.

1. Read `.kiro/steering/deployment.md` and decide the site name and Netlify team. Create or link the site (`netlify login`, then `netlify link` or `netlify init`) yourself.
2. Set environment variables in Netlify (section 2). For the first preview use `AI_PROVIDER=scripted`, or leave it unset. Add `MALLWISP_GEMINI_API_KEY` and `AI_MODEL` only when you want a live call, and never put them in Git.
3. **Preview deploy first:** `netlify deploy` (no `--prod`). Open the preview URL.
4. On the preview, check: the headers with `curl -I` (CSP, nosniff, Referrer-Policy, X-Frame-Options), a deep link such as `/route`, `/.netlify/functions/health`, the demo journey on a phone, and the browser console for CSP violations. Read the function log for the Node version and the response time.
5. Record the facts of section 4 (timeout, credits, rate-limit availability, client IP header, India latency) in a decision record and update `.kiro/steering/deployment.md` section 13.
6. Only after the preview is accepted, approve a production deploy (`netlify deploy --prod`) explicitly.
7. Before going public, finish the publishing checklist in `raw_references/2026-12-02_handover-4.md` section 7 (licence, deleting the `rawfile` branch, the reference mall name in the steering and reference files, the Bix art rights).
