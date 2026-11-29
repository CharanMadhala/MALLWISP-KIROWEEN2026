---
inclusion: auto
name: deployment
description: Netlify-first, portable deployment rules for MallWisp: platform strategy, deployment-aware architecture, netlify.toml, functions, backend and API standards, database and storage flexibility, regional performance, security, cost, Git workflow and readiness checks. Use when designing architecture, writing backend functions, configuring hosting, handling environment variables or preparing a deploy.
---

# Deployment (Netlify first, portable)

Establishes deployment-specific principles, architecture constraints and practices. Netlify is the preferred platform, not a mandatory dependency. **Nothing is deployed or changed in production without the owner's explicit approval.** Locked decisions and sources: `raw_references/locked_decisions/05-deployment-netlify.md`.

## 1. Platform strategy

- Prefer Netlify for frontend hosting, CDN delivery and deployment; Netlify Functions for the small AI backend.
- Render is a portable fallback (the owner has no Render power). Evaluate alternatives only when they bring significant advantages in cost, performance, regional availability, scalability or technical fit, and explain the trade-offs first.
- Never force an architectural decision solely to maintain Netlify compatibility, and avoid unnecessary platform lock-in.
- Do not introduce infrastructure without an established requirement.

## 2. Deployment-aware architecture

- Consider deployment compatibility from day one.
- Keep frontend, backend, AI integrations and static assets responsibilities separate.
- Prefer modular, portable, well-supported technologies; avoid platform-specific APIs in business logic.
- Keep business logic independent of the host: handlers are `(Request) => Promise<Response>` modules in `src/server/handlers/`; `netlify/functions/*.mts` files are thin wrappers; a Render adapter could wrap the same handlers later.
- The app must be migratable to another host without a rewrite.
- No persistent servers or complex infrastructure without a demonstrated need.

## 3. Netlify power workflow (CLI first)

From the `netlify-deployment` power (`POWER.md`):
1. `npm install -g netlify-cli`; `netlify status` (shows linked and user status); `netlify login` only if the user is not logged in.
2. Link or create the site. If git-based: read the remote with `git remote show origin`, then `netlify link --git-remote-url <url>`; if the site is not found, create it (`netlify init`).
3. Confirm dependencies are installed (`npm install`).
4. Deploy: preview with `netlify deploy`; production with `netlify deploy --prod`.
5. **Override of the power's default:** the power suggests a production deploy for new sites. Here: preview first, ask before any production deploy, and never modify production infrastructure without approval.
6. Build configuration lives in `netlify.toml`; add the SPA redirect only for client-routed apps; never put secrets in it.
7. Use Netlify environment variables for secrets; never hardcode.
8. For framework specifics use the official docs via `https://docs.netlify.com/llms.txt` (every doc page has a `.md` version) rather than inventing patterns.
9. Troubleshooting basics: check build logs; confirm the build command and publish directory; verify environment variables.

## 4. Netlify compatibility requirements

- Frontend build compatible with Netlify: supported build command, publish directory, **Node 24 pinned** (in `.nvmrc`, `package.json` `engines`, and `NODE_VERSION`; functions use the build's Node version and Node 24 is also Netlify's fallback runtime).
- `netlify.toml` with: build command `npm run ci:build`, publish directory (`dist`), functions directory (`netlify/functions`), SPA redirect (`/* /index.html 200`), `NODE_VERSION = "24"`, and security headers (CSP, X-Content-Type-Options, Referrer-Policy, frame protection).
- **Build gate:** `ci:build` runs `typecheck`, `lint`, unit tests (`test`), `validate:data` and then `vite build`, so a broken build or invalid data never deploys. Playwright end-to-end tests run locally before a deploy, not inside the Netlify build.
- Functions: TypeScript `.mts` ES modules using web-standard `Request` and `Response`; respect serverless limits for execution time, payload size and memory (default 1024 MB; more only on Pro and Enterprise credit plans); keep functions fast and stateless.
- Support local development and production builds (`netlify dev` or Vite dev server with a local function proxy); verify the production build before deploying.
- Use deploy previews where useful; keep Netlify-specific configuration organised and documented.
- Do not assume every backend requirement must be a Netlify service.

## 5. Backend and API standards

- Keep endpoints independent of frontend implementation.
- Validate inputs and outputs with Zod; consistent response shapes; centralised error handling.
- No authentication is needed now, but apply rate limiting and abuse protection to AI endpoints to protect free credits during judging. Prefer Netlify rate-limiting rules (plan availability unverified). In-function counters only work per function instance, so treat them as a soft extra limit, not the main protection. Also cap request body size and input length.
- Keep AI provider credentials and secrets server-side only.
- Avoid unnecessary requests and inefficient processing; consider execution time, concurrency and cold starts; keep AI calls short with explicit timeouts and bounded retries.
- Use background processing only when a requirement justifies it. Routing is client-side and needs no backend.
- Endpoints (initial): shopping extraction, clarification, location interpretation, and a health check. Document contracts in `docs/api/`.

## 6. Data, storage and assets

- No database now. Data is bundled JSON validated at build time and read through a repository interface; swapping to a database later changes only the repository. Do not prematurely mandate MongoDB, PostgreSQL or Firebase.
- Distinguish database storage, object storage and static asset hosting; they are not interchangeable.
- Bundle fixed assets (Bix art, storefront art, icons, fonts) as optimised static files; consider external object storage only if a real requirement appears.

## 7. Performance and regional considerations

MallWisp is intended for users in India.
- Optimise assets for CDN delivery: WebP, lazy loading, self-hosted fonts, code-split map chunk; minimise initial page load.
- The default Netlify function region is Ohio (`cmh`); each function runs in one region. Evaluate execution regions and the latency between users, functions and AI providers before finalising; measure from India before claiming any performance level or changing region.
- Avoid unnecessary cross-region calls.
- Do not claim regional performance without evidence.

## 8. Security and configuration

- Never expose API keys or private configuration in frontend code; never prefix secrets with `VITE_`.
- Use environment variables and Netlify's secret handling; separate local, preview and production configuration; never commit production secrets.
- Provide `.env.example` documenting `AI_PROVIDER`, `AI_MODEL`, `MALLWISP_GEMINI_API_KEY`, `LOCAL_AI_BASE_URL` and rate-limit settings, with no real values (the Gateway variables are injected by Netlify and are not set by hand).
- Apply input validation, access control where relevant, and API security; perform sensitive operations server-side.
- Review deployment permissions and external integrations before enabling them.
- Check licences and attribution for fonts, icons and libraries.

## 9. AI provider and cost handling

- Failover order: own Gemini key (`MALLWISP_GEMINI_API_KEY`), then the Netlify AI Gateway (`NETLIFY_AI_GATEWAY_KEY`/`NETLIFY_AI_GATEWAY_URL`), then the scripted demo. Local development uses a downloaded local model (`AI_PROVIDER=local`) so free-tier credits are not spent. Variable list and rules: `ai-and-data-integrity.md` section 8.
- AI Gateway facts: it needs at least one production deploy before it works; it never overrides keys you set; context window up to 200k tokens; credit-based; the Free plan limit is 90 credits per minute across the team.
- A scripted demo fallback must work with no AI available.

## 10. Cost and free-tier management

- Prioritise free or low-cost infrastructure for the hackathon.
- Before adopting a service, check current pricing, free-tier quotas, restrictions and potential charges: bandwidth, build minutes, deployments, requests, compute, AI credits, storage.
- Identify hard limits that could pause the app. Netlify Free, Personal and Pro plans are credit-based (per the AI Gateway docs); the function compute meter is GB-hours at 10 credits per GB-hour; check the current free credit quota before launch.
- Do not assume a feature is free because a plan is free. Explain recurring costs before adding paid services. Recheck pricing when making decisions.

## 11. Git and deployment workflow

- Keep the project in Git with a reproducible build; ensure the app builds and tests locally.
- Publish only the team's own work. `.gitignore` excludes third-party reference material (Plinth pack, stock and website screenshots, real-mall data); see `docs/decisions/0001-final-review-decisions.md` (H10).
- Keep deployment configuration with the code and document required environment variables.
- Use separate preview and production environments; verify the production build before deploying.
- Preserve rollback ability (Netlify keeps immutable deploys).
- **Do not deploy to production or modify production infrastructure without explicit approval.**

## 12. Deployment-readiness verification (milestones only)

Production build completes; required environment variables documented and configured; backend endpoints work in the deployed environment; secrets not in the bundle or Git; critical journeys work in the deployed app; responsive layouts and static assets load; error handling and security checks pass; AI fallback works; known limitations documented (function timeout, credits, India latency). Use targeted checks for minor changes.

## 13. Verified versus unverified (29 Nov 2026)

Verified from Netlify docs: functions are web-standard `Request`/`Response` in `netlify/functions`; Node runtime follows the build or falls back to Node 24; default memory 1024 MB; functions are billed in GB-hours on credit plans; AI Gateway details above; default region Ohio. **Not verified:** the synchronous function timeout; the exact current free credit quota; whether Netlify rate-limiting rules are available on the Free plan. Confirm all three before relying on them (roadmap task I-16). Until then, client AI calls use an 8-second timeout and fall back to the scripted demo.

## 14. Important instructions

Netlify is preferred, not mandatory. Do not finalise hosting, backend, database or storage choices without evaluating requirements. Distinguish confirmed platform capabilities from assumptions. Consider cost, performance, maintainability, security and scalability together. Ask before significant infrastructure decisions. Keep deployment practice proportionate to the stage.

## Related files and references

| File | Why it is referenced |
|---|---|
| `engineering-standards.md`, `engineering-practices.md` | Code quality, security, testing, configuration |
| `ai-and-data-integrity.md` | Provider adapter, fallbacks, key handling |
| `development-workflow.md` | When deployment tasks are scheduled and approved |
| `documentation-governance.md` | Setup and deployment documentation |
| `product.md` | Scope and requirements |
| `.kiro/skills/deployment-workflow/SKILL.md` | Step-by-step deploy procedure |
| `raw_references/locked_decisions/05-deployment-netlify.md` | Locked decisions and sources |
