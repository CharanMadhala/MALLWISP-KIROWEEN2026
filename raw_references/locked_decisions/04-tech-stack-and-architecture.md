# 04 - Tech Stack and Architecture (Locked)

Feeds `engineering-standards.md`. Principle: the simplest reliable option that meets the approved requirements, deployable on Netlify from day one, portable to another host.

## 1. Stack

| Area | Choice | Notes |
|---|---|---|
| Language | TypeScript, strict mode everywhere | |
| Frontend | React + Vite, single-page app | Client-side flow driven by a state machine. |
| Styling | Plain CSS with design tokens (adapted from `website_design/css/system.css`) and CSS Modules | No styled-components. |
| Fonts / icons | `@fontsource` Space Grotesk and Inter; `lucide-react` | Self-hosted, no third-party requests. |
| State | Zustand, persisted to localStorage | Powers pause and resume. |
| Validation | Zod, shared by client and server | AI output, API input, dataset checks. |
| Map | Three.js with React Three Fiber, built procedurally from mall data | Only the active floor is built in full detail; other floors are simple extruded outlines; repeated props are instanced; the 3D chunk is lazy-loaded. Fallback: isometric SVG map from the same data. |
| Routing engine | Pure TypeScript in `src/domain`, runs in the browser | Dijkstra with floor-change penalties from lift/escalator/stair preference; exact search over stop orders using precomputed pairwise shortest paths (few stops). |
| Backend | Netlify Functions, TypeScript (`netlify/functions/*.mts`) | AI endpoints only: shopping extraction, location interpretation, clarification. |
| Data | Bundled JSON validated by Zod, behind a repository interface | No database. Swapping in a DB later changes only the repository. |
| Auth | None | Not needed. |
| Tests | Vitest (unit, integration), Playwright (end to end, mobile viewport), ESLint, `tsc` | |
| Package manager | npm | Pin Node LTS in `.nvmrc` and `netlify.toml`. |

## 2. Architecture rules

- Feature-based folders with layered separation: UI, state, domain logic, data access, integrations.
- `src/domain` has no React, DOM or Netlify imports, so it runs in the browser, in functions and in tests.
- Server handlers are plain modules `(Request) => Promise<Response>` in `src/server/handlers/`. `netlify/functions/*.mts` files are thin wrappers. A Render wrapper can be added later without touching handlers.
- Mall data lives in `data/` and is loaded through the repository. No mall values hardcoded in logic.
- Map and routing share stable IDs from the same dataset.
- The map is rendered from data only; no hand-placed coordinates in components.

## 3. Suggested layout (to be confirmed in the first spec)

```
src/
  app/            routing, providers, journey state machine
  features/       assistant, list-review, discovery, location, route-summary, navigation, checklist, completion
  domain/         graph, routing, landmark-resolution, catalogue-matching (pure)
  server/         handlers, ai adapters, prompts
  ui/             shared components (Plinth), tokens
  assets/         bix, storefronts
data/             mall configuration, catalogue, graph, scenarios
netlify/functions/ thin wrappers
docs/             roadmap, decisions, architecture
```

## 4. Quality gates

Targeted tests per change; broader regression at milestones. Priority tests: route calculation, landmark matching, catalogue matching, dataset validation, AI output validation. Run `tsc` and lint on changed areas. Never claim a test passed without running it.

## 5. Performance targets (measure, do not assume)

Lazy-load the map and Bix assets; keep initial JS small; load floor geometry per active floor; verify frame rate on a mid-range phone before polishing. If the 3D map cannot hold a smooth frame rate, switch to the SVG isometric fallback via an approved decision.

## 6. Dependencies

Prefer small, maintained libraries. No new infrastructure without approval. Record the licence of every font, icon and library used.
