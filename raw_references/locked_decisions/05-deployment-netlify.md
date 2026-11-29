# 05 - Deployment and Netlify (Locked)

Feeds `deployment.md`. Sources: Netlify power `netlify-deployment` (`POWER.md`) and Netlify docs fetched on 29 November 2026 (`https://docs.netlify.com/llms.txt`, Functions overview, Functions configuration, Functions usage, AI Gateway).

## 1. Policy

- Netlify is the **primary** target and the code must be Netlify-compatible from the start. Render is the portable fallback (the owner has no Render power).
- **Nothing is deployed until the owner explicitly approves.** The owner will enable deployment after the website is built.
- The power says to do a production deploy when it creates a new site. That default is **overridden**: deploy as a preview first and ask before any production deploy.

## 2. Power workflow (from `POWER.md`)

1. Prefer the Netlify CLI. Install with `npm install -g netlify-cli`; check with `netlify status`; `netlify login` only if not logged in.
2. Link or create the site: if Git-based, read the remote with `git remote show origin`, try `netlify link --git-remote-url <url>`; if not found, `netlify init`.
3. Confirm dependencies are installed.
4. Preview deploy: `netlify deploy`. Production: `netlify deploy --prod` (only with approval).
5. Build config goes in `netlify.toml`. Add the single-page-app redirect only for client-routed apps. No secrets in the file.
6. Secrets only in Netlify environment variables.
7. For framework specifics, use official docs via `llms.txt`; do not invent patterns.
8. Troubleshooting: build logs, build command and publish directory, environment variables.

## 3. Facts verified from docs

- Functions are files in `netlify/functions/`; modern functions use web-standard `Request` and `Response`. `.mts` files run as ES modules.
- The functions runtime follows the build's Node version; if the build version is not a valid runtime it falls back to Node 24.
- Default function memory is 1024 MB; raising it is only on Pro and Enterprise credit plans.
- Functions are billed through credits on credit-based plans (Free, Personal, Pro are credit-based per the AI Gateway docs).
- The default function region is Ohio (`cmh`); each function runs in exactly one region. Whether to change it for users in India must be decided by measurement.
- AI Gateway sets provider environment variables automatically, never overrides keys already set, needs at least one production deploy before it works, has a 200k-token context limit, and a Free-plan limit of 90 credits per minute across the team.
- **Not verified:** the synchronous function timeout. Check before deploying.

## 4. Requirements for the codebase

- `netlify.toml` with build command, publish directory, functions directory, SPA redirect, pinned Node version, and security headers.
- Environment variables documented in `.env.example` (no real values): provider selection, Gemini key, optional local model endpoint, rate-limit settings.
- Keep AI keys server-side only; never in the Vite client bundle (no `VITE_` prefix for secrets).
- Rate-limit AI endpoints (Netlify rate-limiting rules or in-function) to protect free credits during judging.
- Static assets (Bix, storefronts, fonts) ship with the build; use optimised WebP and lazy loading.
- A scripted demo fallback must work with no AI available.
- Keep platform-specific code inside `netlify/` wrappers; handlers stay portable.

## 5. Readiness checklist (milestone only)

Production build passes; environment variables documented and set; endpoints work in the deployed environment; no secrets in bundle or Git; critical journey works end to end; responsive layouts and assets load; error handling verified; limits and latency measured from India documented; rollback path noted.

## 6. Cost rules

Check current free-tier credit limits before choosing settings. Treat AI usage as the main credit risk. Never assume a feature is free because a free plan exists.
