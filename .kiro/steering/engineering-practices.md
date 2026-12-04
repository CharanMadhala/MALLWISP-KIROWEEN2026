---
inclusion: auto
name: engineering-practices
description: Detailed MallWisp engineering practices: project layout, screen routing, domain algorithms (routing, stop order, checkpoints, instructions), testing, performance budgets, browser support, API and backend, AI code standards, build gates, Git and publishing, dependencies, configuration and scalability. Use when writing, reviewing or testing code, setting up the project, adding dependencies or tooling, or changing build and configuration.
---

# Engineering Practices (detail)

Companion to `engineering-standards.md` (always-on core). Sources: `raw_references/steering_file_building_explanation/engineering_standards.txt`, `docs/decisions/0001-final-review-decisions.md`. Apply proportionately; see the credit-efficiency rules in the core file.

## 1. Project layout (confirm in the first spec)

```
src/
  app/              router, providers, journey state machine, persistence
  features/         welcome, assistant, list-review, discovery, location, planning,
                    route-summary, navigation, checklist, completion
  domain/           graph, routing, ordering, checkpoints, instructions,
                    landmark-resolution, catalogue-matching (pure TS)
  server/           handlers/, ai/ (provider adapters), prompts/
  ui/               shared Plinth components, tokens, shell (header, footer, progress)
  assets/           bix/, storefronts/, fonts/
data/               mall/hollow-moon/ (layout/, *.json), schemas/, fixtures/valid/, fixtures/invalid/
netlify/functions/  thin wrappers around server handlers
scripts/            generate-graph/, validate-data/, bix-cutout/
design/             wireframes/, previews/ (static, not part of the app build; the visual target, copied into src/, never imported)
docs/               roadmap.md, decisions/, architecture/, api/, data/, setup/, testing/
```

Folders are created when needed. Features own their UI, state and tests; shared code moves to `ui/` or `domain/` only when two features use it.

**Building from the previews (decision 0007).** Each screen and shared component is rebuilt from its approved preview in `design/previews/`: port the tokens from `design/previews/assets/mallwisp.css` into `src/ui/` tokens, and rebuild markup and styles as React components with CSS Modules. Never import, link or load files from `design/` in `src/`, `index.html`, Vite config or tests. Compare the result against the preview at 390px and 1280px before calling a UI task done.

## 2. Architecture details

- Interfaces between modules: a repository interface for data; a provider adapter interface for AI; a renderer interface for the map so the isometric SVG fallback can replace the 3D renderer.
- Keep catalogue, navigation and discovery modules reasonably independent; keep core logic independent of mall data; avoid hardcoded values that should be configurable (floor list, preference defaults, thresholds).
- Design clear interfaces for future integrations without building them.

## 3. Screen routing and journey state

- **React Router** with one route per screen: `/` (welcome), `/assistant`, `/list`, `/discover`, `/start`, `/planning`, `/route`, `/navigate`, `/store/:storeId`, `/done`.
- **Journey state machine** (in `src/app/`) holds explicit states and allowed transitions for the 12-step journey. Route guards redirect to the earliest incomplete step (for example `/route` without a confirmed start goes to `/start`).
- **Back button:** returns to the previous step with data kept; leaving `/navigate` asks whether to pause.
- **Persistence:** Zustand state saved to localStorage with a `schemaVersion`. On load, validate with Zod; if invalid or from an older version, show a short message and start a fresh session. Never trust stored data without validation.
- **Start over:** confirmation dialog, then clear persisted state and go to `/`.
- Netlify SPA redirect (`/* /index.html 200`) makes deep links and refresh work.

## 4. Domain algorithms (deterministic)

**Shortest paths.** Dijkstra (or A* with a straight-line heuristic) over the graph. Edge weights are seconds (see `mall-data.md` section 6A). Connector costs follow the preference multiplier. Fire stairs and fire exits have no routable edges.

**Stop ordering.** Precompute pairwise shortest paths between the start and all destinations. With up to 8 destinations, use exact search over orders (Held-Karp dynamic programming or permutation search with pruning; 8! is 40,320 orders and is fast). Manual reordering by the user overrides the optimiser. Several items at one store are one stop.

**Facility stop insertion.** Try inserting the facility at every position in the remaining route and pick the one with the smallest added cost (cheapest insertion). Pick the facility instance (for example which washroom) that minimises the added cost. In the app a facility stop is always placed as the very next stop (owner choice, decision 0029); a restaurant the shopper picks is added as the next stop with `addPlaceStop` (decision 0034).

**Rerouting.** Recompute the remaining route from the newly confirmed node with the remaining destinations, keeping the user's manual order if one was set.

**Checkpoint extraction.** Walk the node path and create a checkpoint at:
- a heading change of 30 degrees or more;
- a junction (node degree 3 or more) where the route changes corridor;
- each connector entry and exit (lift, escalator, stairs), with a floor-change confirmation;
- each destination entrance.
Merge consecutive edges with no checkpoint into one instruction. Do not place checkpoints closer than 15 m apart, except at connectors and destinations.

**Instruction text (templates, no AI).** Examples: "Walk {distance} m towards {landmark}", "Turn {left|right} at {landmark}", "Take {connector name} {up|down} to {floor display name}", "{Store} is on your {left|right}". Left or right comes from the sign of the 2D cross product of the incoming and outgoing directions (with `y` pointing south). `{landmark}` is the nearest named store or facility within 10 m of the checkpoint. Distances are rounded to the nearest 10 m.

**Landmark resolution.** Deterministic pipeline first, AI only on a shortlist (see `ai-and-data-integrity.md` section 6).

## 5. Code conventions

- File names: components `PascalCase.tsx`, modules `kebab-case.ts`, tests `*.test.ts(x)`, CSS Modules `Name.module.css`.
- One exported component per file; hooks start with `use`; `UPPER_SNAKE_CASE` only for true constants.
- Prefer named exports; types and Zod schemas live next to the owning module; shared contracts in `src/domain/types`.
- No `any`; no non-null assertions without a comment; prefer union types to enums.
- Keep functions short and pure where possible; side effects at the edges.
- Accessible markup first: semantic elements, labels, keyboard support.
- Format prices and numbers with `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })`.

## 6. Testing strategy

Balanced, with stronger coverage for critical logic.
- **Unit (Vitest):** graph building, shortest paths, preference penalties, stop ordering, facility insertion, checkpoint extraction, instruction templates (left and right), rerouting, landmark resolution pipeline, catalogue matching and ranking, validators, prompt-output parsers, persistence restore.
- **Integration:** extraction handler with the scripted provider; discovery plus selection; location resolution plus confirmation; reroute after a position change; pause and resume; route guards.
- **End to end (Playwright):** the demo journey on a mobile viewport (for example 390 x 844) plus one desktop run; error paths (AI unavailable, ambiguous location, disconnected route).
- **Data tests:** `npm run validate:data`; invalid fixtures in `data/fixtures/invalid/` must fail.
- **AI tests:** always use the scripted provider; recorded example inputs and outputs; schema conformance; unknown-ID rejection; timeouts and malformed responses. Never call a live model in tests or CI.
- Add a regression test with each bug fix. Targeted runs during development; full regression at milestones; comprehensive verification before declaring Initial Mode complete (`mallwisp-validation` skill). Do not test trivial changes or duplicate coverage.

## 7. Performance budgets (measure at milestones)

| Metric | Budget |
|---|---|
| Initial JavaScript (gzipped, excluding the map chunk) | 200 KB or less |
| Map chunk (Three.js, React Three Fiber, scene code; lazy-loaded) | 600 KB or less gzipped |
| Largest Contentful Paint on a mid-range phone over 4G | 2.5 s or less |
| Map frame rate on a mid-range phone | 30 fps or more while panning |
| Bix sprite | Under 100 KB each (WebP) |
| Route calculation (8 stops) | Under 100 ms in the browser |

Practices: memoise only after measuring; lazy-load the map, Bix sprites and per-floor geometry; WebP images; self-hosted fonts with `font-display: swap`; instance repeated props; simplify non-active floors; cap device pixel ratio at 2 on mobile; pause rendering when the tab is hidden; avoid premature optimisation.

## 8. Browser support

Latest two versions of Chrome, Edge, Firefox and Samsung Internet; Safari and iOS Safari 16 or newer. If WebGL2 is unavailable or the map cannot hold the frame-rate budget, the app switches to the isometric SVG map automatically. The steps list (text instructions) always works.

## 9. API and backend

- Response shape: `{ ok: true, data }` or `{ ok: false, error: { code, message } }`.
- Separate handlers, business logic and data access; centralised error mapping.
- Validate parameters and payloads (Zod); limit body size and input length.
- Clear contracts in `docs/api/`; never expose internal details.
- Add caching, versioning or resilience only for a real requirement.

## 10. AI integration code standards

Follow `ai-and-data-integrity.md`. Provider adapter interface `generateStructured(schema, prompt, options)`; adapters for Gemini, Netlify AI Gateway, local (OpenAI-compatible) and scripted; failover order as defined there; timeouts via `AbortController` (8 s default until the Netlify timeout is verified); bounded retries with backoff; typed failure results; prompts as versioned templates; no model calls in `src/domain`; no secrets in logs.

## 11. Security details

Validate and sanitise inputs (length limits, strip control characters); render AI text as text, never as HTML; no `dangerouslySetInnerHTML` with untrusted content; CSP and security headers via `netlify.toml`; rate limiting on AI endpoints; review third-party dependencies; avoid collecting personal data.

## 12. Build gates and scripts

`package.json` scripts: `dev`, `build`, `preview`, `typecheck`, `lint`, `test`, `test:e2e`, `validate:data`, `generate:graph`, `bix:cutout`, and `ci:build` (= `typecheck` + `lint` + `test` + `validate:data` + `build`). Netlify runs `ci:build`. Run `test:e2e` locally before any deploy.

## 13. Asset scripts

- **Graph generator** (`scripts/generate-graph/`): see `mall-data.md` section 6B.
- **Bix cutout** (`scripts/bix-cutout/`): one-time dev script using `sharp` only, with plain pixel maths for the background removal (the `@imgly/background-removal-node` candidate is AGPL-3.0 and was rejected, decision 0018); it is a dev-only tool, never bundled into the app. Rules in `bix.md` section 9. Every output is reviewed by the owner before use.

## 14. Documentation and comments

Document important modules, decisions and complex logic; explain non-obvious algorithms and constraints; keep API contracts and setup instructions accurate; avoid comments that restate code; documentation reflects actual implementation (see `documentation-governance.md`).

## 15. Git, publishing and version control

- Meaningful branch names (`feature/<sprint>`, `fix/<topic>`); descriptive commit messages; small logical commits; review before committing.
- Never commit secrets, generated clutter or local settings.
- **Publishing:** only the team's own work is committed. `.gitignore` excludes `raw_references/website_design/`, the anime and stock image folders, and `raw_references/mall_layout/`. Adapted Plinth CSS inside the app is allowed by its licence, with attribution kept (credit Uiverse and the original creator in the README). Add an MIT `LICENSE` unless the hackathon rules require another licence.
- Never perform destructive Git operations (force push, hard reset, branch deletion) or push to a remote without explicit approval.

## 16. Dependencies

Prefer stable, maintained libraries; check compatibility and licence before adding; no packages for trivial needs; no duplicates; update responsibly; remove unused ones; record licences of fonts, icons and libraries in the README.

## 17. Configuration and environment

Keep secrets out of source; validate required environment variables at startup (Zod); `.env.example` without credentials (variables listed in `deployment.md`); separate development, test, preview and production configuration; do not commit local settings.

## 18. Scalability and technology awareness

Extensible without engineering for hypothetical scale: more malls through data and configuration; independent modules; minimal interfaces for future integrations; no microservices. Apply practices suited to React, TypeScript and Netlify Functions; if a framework limit blocks a standard, explain it and use the best supported alternative.

## Related files and references

| File | Why it is referenced |
|---|---|
| `engineering-standards.md` | Always-on core rules |
| `deployment.md` | Netlify compatibility, build gate, environment |
| `ai-and-data-integrity.md` | AI pipeline, providers, fallback |
| `mall-data.md`, `dataset-engineering.md` | Units, costs, layout generation, validation |
| `product.md` | Screen behaviour and journey rules |
| `design-system-components.md` | Component implementation targets |
| `bix.md` | Bix cutout rules |
| `development-workflow.md`, `sprint-and-spec-guide.md` | Task and validation flow |
| `documentation-governance.md` | Documentation rules |
| `docs/decisions/0001-final-review-decisions.md` | Decisions behind these practices |
