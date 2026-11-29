---
inclusion: always
---

# Engineering Standards (core)

Professional engineering applied proportionately: high quality without overengineering or wasted credits. This always-on file holds the rules every code change needs. Detailed practices (testing, API and backend, performance, Git, dependencies, configuration, scalability) are in `engineering-practices.md`, which loads automatically for code work. Deployment-compatibility rules live in `deployment.md`. Product and design come from `product.md` and `design-system.md`.

## 1. Locked stack

TypeScript (strict); React + Vite single-page app with React Router (one route per screen, guarded by the journey state); plain CSS tokens with CSS Modules; Zustand (localStorage); Zod shared by client and server; Three.js with React Three Fiber for the 3D map (isometric SVG fallback if performance fails); routing engine as pure TypeScript in `src/domain` running in the browser; Netlify Functions for AI endpoints only; bundled JSON data behind a repository interface (no database, no auth); Vitest, Playwright, ESLint and `tsc`; npm; Node LTS pinned. Do not add technologies without approval; do not force practices from one stack onto another. Source: `raw_references/locked_decisions/04-tech-stack-and-architecture.md`.

## 2. Architecture and modularity

- Feature-based organisation combined with modular components and layered separation: UI, state, domain logic, data access, integrations.
- Every module has one clear responsibility and defined interfaces; avoid tight coupling and circular dependencies.
- `src/domain` has no React, DOM or Netlify imports.
- Server handlers are `(Request) => Promise<Response>` modules in `src/server/handlers/`; `netlify/functions/*.mts` are thin wrappers.
- Mall data lives in `data/`; mall-specific values never hardcoded in logic; map and routing share stable IDs.
- Avoid unnecessary architectural complexity. Do not introduce microservices or distributed systems.

## 3. Code quality

Apply SOLID where appropriate; DRY without unnecessary abstraction; separation of concerns; meaningful names; simple, readable, maintainable code; focused functions and components; avoid deep nesting, duplication and convoluted conditions; comments explain decisions and non-obvious behaviour, not the obvious.

## 4. Reusability

Build reusable components and utilities where a real reuse case exists. Do not duplicate shared business logic. Keep consistent interfaces and naming. Keep reusable components independent of screens. Do not create generic abstractions prematurely; prefer straightforward implementations.

## 5. Type safety and defensive handling

Strict types everywhere; clear interfaces and data contracts; validate external input at boundaries (user input, API payloads, AI output, localStorage, datasets); treat API responses, third-party data and AI output as untrusted; structured, predictable errors; handle loading, empty, success, failure and unexpected states; prevent malformed data from spreading; meaningful messages and recovery; never silently swallow errors or use unsafe assertions to bypass validation.

## 6. Security (security-first, proportionate)

No keys or secrets in client code or Git; environment variables for configuration; validate and sanitise inputs; server-side validation for AI endpoints; rate limiting on AI endpoints; avoid collecting unnecessary data; review dependency security and maintenance; do not add authentication infrastructure the product does not need.

## 7. Testing (summary)

Balanced and risk-based. Unit tests for routing, landmark resolution, catalogue matching and validators; integration tests for important flows; end-to-end tests for the critical journey on a mobile viewport; regression tests with bug fixes; error and edge cases. Run targeted tests per change; broader regression at milestones. Details in `engineering-practices.md`. Never claim a test passed unless it ran.

## 8. Code-change discipline

Understand existing code before modifying it. Inspect relevant files and dependencies. Make focused, minimal changes. Avoid rewriting whole files when a targeted edit suffices. Preserve existing functionality unless a change is required. Identify affected modules before changing shared logic. No unrelated refactoring. Verify changes with appropriate tests or manual checks. Ask approval for major architectural changes, breaking interfaces or removing functionality.

## 9. Credit efficiency and proportionality (important)

1. No overengineering: no enterprise complexity, patterns, infrastructure or dependencies for simple needs.
2. Task-appropriate validation: pick checks by risk and scope.
3. Targeted verification after small changes; comprehensive checks at milestones.
4. Avoid repeated planning and analysis for straightforward tasks.
5. Reuse existing components, utilities and modules before creating new ones.
6. Preserve working functionality; do not refactor unrelated code.
7. Explain significant decisions; keep routine ones brief.
8. Ask before costly changes: rewrites, migrations, new infrastructure, large complexity increases.
9. Quality over quantity: a small, reliable implementation beats layered abstraction.
10. "Always" means guidance is always loaded, not that every check runs on every change.

## Related files and references

| File | Why it is referenced |
|---|---|
| `engineering-practices.md` | Detailed testing, API, performance, Git, dependency and configuration practice |
| `product.md` | Approved requirements and constraints |
| `design-system.md`, `design-system-components.md` | Frontend tokens and components |
| `bix.md` | Bix assets and functionality |
| `deployment.md` | Netlify compatibility and deployment standards |
| `ai-and-data-integrity.md` | AI validation and data safety |
| `dataset-engineering.md` | Dataset validation |
| `development-workflow.md` | Task and validation workflow |
| `documentation-governance.md` | Technical documentation rules |
