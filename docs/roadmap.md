# MallWisp Master Task List (Roadmap)

The authoritative list of approved development work. Rules: `.kiro/steering/project-planning.md`. Workflow: `.kiro/steering/development-workflow.md` and `sprint-and-spec-guide.md`. Decisions: `docs/decisions/`. The whole application is broken into tasks from high priority to low priority (main features to add-ons), in an Initial section (all essential features, medium animation) and a Final section (refinement, high animation).

**Status values:** Proposed, Awaiting clarification, Awaiting approval, Approved, Ready, In progress, Blocked, In review, Verified, Complete, Deferred. Mark Complete only after verification. The owner approves any change to the order.

**Task fields:** ID, name, outcome, priority, dependencies, status, sprint, spec, verification, notes. **IDs are stable labels and are never renumbered; the order of the list is the priority.** `[ ]` = not complete, `[x]` = verified (ticked by the `update-task-checkbox` hook when a spec's final "Validate sprint and update roadmap" task passes). Each spec names its roadmap IDs in a `Roadmap:` header.

## Stage status

| Stage | Description | Status |
|---|---|---|
| 1 | Plan only: lock product, steering, skills, hooks; wireframes and component previews | In progress (steering, skills, hooks final; wireframes and previews pending) |
| 2 | Master task list | Created (this file); owner to review |
| 3 | Spec-driven sprints | Not started |
| 4 | Deployment | Not started (owner approval required) |

## Sprint grouping (proposed; the owner approves each sprint)

| Sprint | Spec folder | Tasks | Theme |
|---|---|---|---|
| S0 | n/a for I-01; `.kiro/specs/s0-foundation/` for I-02, I-14 | I-01, I-02, I-14 | Design lock, scaffold and app shell, Bix cutouts |
| S1 | `s1-mall-dataset` | I-03 | Mall dataset foundation |
| S2 | `s2-routing-engine` | I-04 | Multi-floor routing engine |
| S3 | `s3-map-poc` | I-05 | 3D map proof of concept |
| S4 | `s4-assistant` | I-06, I-07, I-13 | AI adapter, assistant, editable list, welcome screen |
| S5 | `s5-discovery` | I-08 | Discovery and selection |
| S6 | `s6-location-and-route` | I-09, I-10 | Location resolution, route summary, planning animation |
| S7 | `s7-navigation` | I-11 | Navigation experience and controls |
| S8 | `s8-checklist-completion` | I-12 | Checklist and completion |
| S9 | `s9-quality-and-readiness` | I-15, I-16 | End-to-end testing and deployment readiness |
| F-sprints | `f<n>-<slug>` | F-01 to F-06 | Final Mode refinement |

## Initial Mode tasks (priority order)

### Foundation (S0, S1)

- [ ] **I-01 Website design lock.**
  - Outcome: approved screen inventory, component inventory, whole-site wireframes (`design/wireframes/`), shared component previews with mock data (`design/previews/`), palette (including night and map tokens) with contrast checks, logo and app shell design.
  - Priority: highest. Depends on: none. Status: **In review**: page frame locked (option C, decision 0003); screen inventory, navigation map, component library, palette and clickable previews of all screens built in `design/`; screens 1, 3, 4, 5, 8, 9 (provisional) and 12 chosen (decisions 0004-0006); `design/` is the visual target the app copies (decision 0007). Waiting for the teammate's review and the final design lock (see `raw_references/2026-11-30_handover.md`). Sprint: S0. Spec: n/a (uses `web-architect.md`). Verification: owner approval at the design lock.
- [ ] **I-02 Project scaffold, repository and app shell.**
  - Outcome: Git repository with `.gitignore` (already present) and MIT `LICENSE` (unless the hackathon rules say otherwise); Vite + React + TypeScript strict; tokens and shared UI components from the approved previews; app shell (header with brand mark, progress indicator, Start over; footer with honesty labels); React Router with one route per screen and guards; journey state machine skeleton; Zustand persistence with versioned, validated restore; lint, typecheck, Vitest and Playwright; `netlify.toml` with the `ci:build` gate and Node 24; `.env.example`; scripts listed in `engineering-practices.md` section 12. No deploy, no push without approval.
  - Depends on: I-01. Status: Approved. Sprint: S0.
- [ ] **I-14 Bix cutout pipeline.**
  - Outcome: `scripts/bix-cutout/` with crop config, background removal, Apple-logo patch, shadow removal, WebP export without upscaling, alt text; owner-reviewed sprites in `src/assets/bix/`; placeholders used until review passes.
  - Depends on: I-02. Status: Approved. Sprint: S0. Notes: rules in `bix.md` section 9; check the background-removal library licence in the spec.
- [ ] **I-03 Mall dataset foundation.**
  - Outcome: approved blueprint (`mall-data.md`); taxonomy (`categories.json`); authored floor layouts; graph generator; store roster; catalogue; landmarks and aliases; facilities including public stairs; validator; valid and invalid fixtures; scenarios.
  - Depends on: blueprint approval, I-02. Status: Awaiting approval (blueprint). Sprint: S1. Notes: approval-gated workflow in `dataset-engineering.md`; run `validate:data` explicitly.

### Hard engineering challenges (S2, S3)

- [ ] **I-04 Multi-floor routing engine.**
  - Outcome: shortest paths with connector costs and preference multipliers; exact stop ordering (up to 8 stops); cheapest facility insertion; checkpoint extraction and templated instructions; rerouting; disconnected-graph handling; unit tests; route calculation under 100 ms.
  - Depends on: I-03. Status: Approved. Sprint: S2. Notes: multi-agent workflow allowed; Opus review of the algorithm design.
- [ ] **I-05 3D mall map proof of concept.**
  - Outcome: floors rendered from the layout files; three-quarter camera; active-floor detail; faded or hidden other floors; route line; Bix marker (placeholder allowed); facility markers; side multi-floor view; performance budget check on a mid-range phone; lazy loading; automatic SVG fallback decision and renderer interface.
  - Depends on: I-03, I-04. Status: Approved. Sprint: S3. Notes: multi-agent workflow allowed.

### Shopping experience (S4, S5)

- [ ] **I-06 AI provider adapter and scripted fallback.**
  - Outcome: adapter interface; Gemini, Netlify AI Gateway, local and scripted adapters; failover order; environment variables as in `ai-and-data-integrity.md`; schemas generated from the taxonomy; 8 s timeouts; bounded retries; rate limiting; AI-call budget logging; local model chosen.
  - Depends on: I-02, I-03 (taxonomy). Status: Approved. Sprint: S4. Notes: multi-agent workflow allowed.
- [ ] **I-07 Shopping assistant and editable list (Screens 2, 3).**
  - Outcome: extraction of the fixed demo prompt; clarification (max two rounds); unmatched requests; manual entry; demo list; edit and confirm.
  - Depends on: I-06, I-03. Status: Approved. Sprint: S4.
- [ ] **I-13 Welcome screen (Screen 1).**
  - Outcome: welcome hero with Bix, Start shopping, Try demo list, midnight theme, error and reduced-motion states.
  - Depends on: I-02, I-14 (or placeholders). Status: Approved. Sprint: S4.
- [ ] **I-08 Product discovery and selection (Screen 4).**
  - Outcome: deterministic matching on the taxonomy; attribute and brand ordering; templated explanations; comparison; explicit destination selection; same-store grouping.
  - Depends on: I-03, I-07. Status: Approved. Sprint: S5.

### Location and route (S6)

- [ ] **I-09 Starting location resolution (Screen 7).**
  - Outcome: deterministic-first resolution pipeline with AI on a shortlist; confidence handling; candidates; map confirmation; manual fallbacks (landmark list, map tap; no QR).
  - Depends on: I-03, I-05, I-06. Status: Approved. Sprint: S6.
- [ ] **I-10 Route summary and planning animation (Screens 8, 5).**
  - Outcome: order, distance, time, preferences (lift, escalator, public stairs), recalculation, progress-linked planning animation.
  - Depends on: I-04, I-08, I-09. Status: Approved. Sprint: S6.

### Navigation experience (S7, S8)

- [ ] **I-11 Navigation screen and in-journey controls (Screens 9, 10).**
  - Outcome: checkpoint instructions; instruction vs arrival; steps list; I'm somewhere else; skip; change next; facility stop; pause; resume with location confirmation; facility filters; floor transitions; Bix guidance.
  - Depends on: I-04, I-05, I-10. Status: Approved. Sprint: S7.
- [ ] **I-12 Store checklist and completion (Screens 11, 12).**
  - Outcome: purchase marking; store done; summary; optional "Guide me to an exit".
  - Depends on: I-11. Status: Approved. Sprint: S8.

### Quality (S9)

- [ ] **I-15 End-to-end testing and responsive pass.**
  - Outcome: demo scenario end to end; edge cases; mobile viewport; accessibility basics; performance budgets; browser matrix; regression; Initial Mode declared complete by the owner.
  - Depends on: all I- tasks above. Status: Approved. Sprint: S9.
- [ ] **I-16 Deployment readiness (deploy only with owner approval).**
  - Outcome: Netlify config verified locally; env documentation; readiness checklist; verify the function timeout, credit quota and rate-limit availability; India latency measurement; preview deploy if approved.
  - Depends on: I-15. Status: Approved. Sprint: S9. Skill: `deployment-workflow`.

## Final Mode tasks

Start only after Initial Mode is complete and the whole app is verified. Separate refinement sprints.

- [ ] **F-01 Visual polish and animation.** Rich transitions, floor-transition animation, planning animation, micro-interactions. Status: Proposed.
- [ ] **F-02 Original costume characters for Welcome.** Original illustrations (not stock). Status: Proposed.
- [ ] **F-03 Storefront stickers and loading backdrop.** Store sticker set in the approved style; Archist-style backdrop. Status: Proposed.
- [ ] **F-04 Product imagery.** Replace category illustrations with licensed or original art. Status: Proposed.
- [ ] **F-05 Optional 3D Bix spike.** Pass criteria in `bix.md`. Status: Deferred.
- [ ] **F-06 Hackathon submission assets.** Video, write-up, Kiro evidence (specs, steering, hooks, decisions, tests, `design/`). Status: Proposed.

## Deferred

- Shopping history.
- Multiple malls, retailer integrations, live inventory.
- Accessibility-aware routing beyond the lift, escalator, stairs preference.
- Real-time indoor positioning, shopper card hardware, camera and microphone input.
- Anything out of scope in `product.md` (including QR scanning).

## Open decisions

- Palette hex values, night and map tokens (preview approval, I-01).
- Logo and app shell design (I-01).
- Hollow Moon Mall store roster and blueprint approval (I-03).
- Local AI model for development (I-06 spec).
- Background-removal library licence (I-14 spec).
- Netlify function timeout, credit quota, rate-limit availability and India latency (I-16).
- Hackathon publishing rules: public repo, licence, `.kiro` inclusion (owner; see `raw_references/TEMP-publishing-explained.md`).
- Product imagery source (F-04).

## How to continue (hand-off)

0. **Current hand-off: read `raw_references/2026-11-30_handover.md` first** (design review and lock by the teammate, then the sprints phase).
1. Read `docs/kiro-setup-overview.txt`, then `.kiro/steering/product.md`, `development-workflow.md` and `docs/decisions/`.
2. Make sure you have: Kiro signed in; the `netlify-deployment` power installed; the private reference folders (listed in `.gitignore`) at the same paths. Kiro memories are per user, so rely on the files, not memory.
3. Pick the highest-priority eligible task (dependencies verified) with the `task-implementation` skill.
4. Create one native spec per sprint at `.kiro/specs/s<n>-<slug>/` with a `Roadmap:` header; get approval at requirements, design and tasks; end `tasks.md` with "Update affected documentation" and "Validate sprint and update roadmap".
5. Validate with the `mallwisp-validation` skill; statuses here change only for verified work.
6. Model strategy: Sonnet 5.5 as primary; selective Opus 5.5 for independent reviews and hard problems; memories on; multi-agent only for AI integration, multi-floor navigation and the 3D map.
7. Never deploy or push to a remote without the owner's explicit approval.
