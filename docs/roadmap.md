# MallWisp Master Task List (Roadmap)

The authoritative list of approved development work. Rules: `.kiro/steering/project-planning.md`. Workflow: `.kiro/steering/development-workflow.md` and `sprint-and-spec-guide.md`. Decisions: `docs/decisions/`. The whole application is broken into tasks from high priority to low priority (main features to add-ons), in an Initial section (all essential features, medium animation) and a Final section (refinement, high animation).

**Status values:** Proposed, Awaiting clarification, Awaiting approval, Approved, Ready, In progress, Blocked, In review, Verified, Complete, Deferred. Mark Complete only after verification. The owner approves any change to the order.

**Task fields:** ID, name, outcome, priority, dependencies, status, sprint, spec, verification, notes. **IDs are stable labels and are never renumbered; the order of the list is the priority.** `[ ]` = not complete, `[x]` = verified (ticked by the `update-task-checkbox` hook when a spec's final "Validate sprint and update roadmap" task passes). Each spec names its roadmap IDs in a `Roadmap:` header. **Sub-entries:** a large task may be split into lettered sub-entries (for example I-02a, I-02b, I-02c). The parent ID is kept, is never renumbered and is ticked by hand only after every sub-entry is `[x]`. A spec's `Roadmap:` header lists only its own sub-ID, so the hook never ticks a parent.

## Stage status

| Stage | Description | Status |
|---|---|---|
| 1 | Plan only: lock product, steering, skills, hooks; wireframes and component previews | **Done** (design locked 30 November 2026, decision 0009) |
| 2 | Master task list | Done (this file) |
| 3 | Spec-driven sprints | Started (S0a to S8 verified; S4 `s4-assistant` covers I-07 and I-13; S5 `s5-discovery` covers I-08; S6 `s6-location-and-route` covers I-09, I-10 and I-17a; S7 covers I-11; S8 covers I-12; S9a is in review; S10 `s10-initial-gaps` is verified locally for I-16a and adds to I-15, which stays in review; I-16b and I-17b are open and need the owner). The README exists (S10) |
| 4 | Deployment | Not started (owner approval required) |

## Sprint grouping (proposed; the owner approves each sprint)

| Sprint | Spec folder | Tasks | Theme |
|---|---|---|---|
| n/a | n/a (uses `web-architect.md`) | I-01 | Design lock (complete) |
| S0a | `s0a-scaffold-tooling` | I-02a | Repository, scaffold and tooling |
| S0b | `s0b-tokens-shell` | I-02b | Tokens, fonts, shared UI and app shell |
| S0c | `s0c-router-journey` | I-02c | Router, guards, journey state machine, persistence, Start over dialog |
| S0d | `s0d-bix-cutouts` | I-14 | Bix cutouts (verified) |
| S1 | `s1-mall-dataset` | I-03 | Mall dataset foundation |
| S2 | `s2-routing-engine` | I-04 | Multi-floor routing engine |
| S3 | `s3-map-poc` | I-05 | 3D map proof of concept |
| S4a | `s4a-ai-adapter` | I-06 | AI provider adapter and scripted fallback (split from S4, approved by the owner) |
| S4 | `s4-assistant` | I-07, I-13 | Assistant, editable list, welcome screen |
| S5 | `s5-discovery` | I-08 | Discovery and selection |
| S6 | `s6-location-and-route` | I-09, I-10, I-17a (verified); I-17b open | Location resolution, route summary, planning animation, taxonomy wiring; the live AI check (I-17b) waits for the owner's key |
| S7 | `s7-navigation` | I-11 | Navigation experience and controls |
| S8 | `s8-checklist-completion` | I-12 | Checklist and completion |
| S9a | `s9a-quality` | I-15 | End-to-end testing and responsive pass (Chromium only; the owner's checks are listed in `docs/testing/s9a-verification.md`) |
| S9b | `s9b-deployment-readiness` | I-16b | Preview deploy and the unverified Netlify facts (not started; needs the owner; the local part, I-16a, was done in S10) |
| S10 | `s10-initial-gaps` | I-15 (gaps), I-16a | Tablet and opt-in cross-browser e2e, Bix map marker, frame-rate work, walking totals, disconnected-route seam, README, local deployment readiness (verified locally; see `docs/testing/s10-verification.md`) |
| F-sprints | `f<n>-<slug>` | F-01 to F-06 | Final Mode refinement |

## Initial Mode tasks (priority order)

### Foundation (S0a, S0b, S0c, I-14, S1)

- [x] **I-01 Website design lock.**
  - Outcome: approved screen inventory, component inventory, whole-site wireframes (`design/wireframes/`), shared component previews with mock data (`design/previews/`), palette (including night and map tokens) with contrast checks, logo and app shell design.
  - Priority: highest. Depends on: none. Status: **Complete**. Sprint: n/a (design lock). Spec: n/a (uses `web-architect.md`). Verification: owner approval at the design lock, decision 0009 (header, selected card and Navigation theme in decision 0008). Notes: `design/previews/` is the visual target the app copies (decision 0007). Further design changes are made in Final Mode (see F-01).
- [x] **I-02 Project scaffold, repository and app shell (parent of I-02a, I-02b, I-02c).**
  - Outcome: Git repository with `.gitignore` (already present); the licence (MIT `LICENSE` or another) is **deferred**: the owner will look into it later, so no `LICENSE` file is created until then (see Open decisions); Vite + React + TypeScript strict; tokens and shared UI components from the approved previews; app shell (header with brand mark, progress indicator, Start over; footer with honesty labels); React Router with one route per screen and guards; journey state machine skeleton; Zustand persistence with versioned, validated restore; lint, typecheck, Vitest and Playwright; `netlify.toml` with the `ci:build` gate and Node 24; `.env.example`; scripts listed in `engineering-practices.md` section 12. No deploy, no push without approval.
  - Depends on: I-01. Status: Complete (ticked by the owner on 1 December 2026; I-02a, b and c verified). Sprint: S0a, S0b, S0c. Notes: **tick by hand only after I-02a, I-02b and I-02c are all `[x]`**; the hook never ticks it because no spec lists I-02 in its `Roadmap:` header. The split into sub-entries was approved by the owner in the S0a requirements update. Other tasks that depend on I-02 (I-03, I-06, I-13, I-14) stay unchanged and wait for the parent.
  - [x] **I-02a Scaffold and tooling.**
    - Outcome: repository files and ignore checks (no `LICENSE`, deferred); Node 24 pin (`.nvmrc`, `engines`, `NODE_VERSION`); Vite + React + TypeScript strict app rendering a plain placeholder page; ESLint, `tsc`, Vitest and Playwright (mobile and desktop smoke test); all scripts from `engineering-practices.md` section 12, with `validate:data`, `generate:graph` and `bix:cutout` as plain stubs that print "not implemented yet" and exit 0 (real implementations in I-03 and I-14; `validate:data` must be replaced by the real validator in I-03); `netlify.toml`; `.env.example`; setup documentation in `docs/setup/`.
    - Depends on: I-01. Status: **Verified**. Sprint: S0a. Spec: `s0a-scaffold-tooling`. Verification: on Node 24 only (`node --version` checked first); report in `docs/testing/s0a-verification.md`.
  - [x] **I-02b Tokens, fonts, shared UI and app shell.**
    - Outcome: design tokens ported from `design/previews/assets/mallwisp.css`; self-hosted fonts; shared UI components from the approved previews; app shell (header with brand mark and progress indicator, footer with honesty labels).
    - Depends on: I-02a. Status: **Verified**. Sprint: S0b. Spec: `s0b-tokens-shell`. Verification: on Node 24 only (`node --version` checked first); report in `docs/testing/s0b-verification.md`.
  - [x] **I-02c Router, guards, journey state machine, persistence, Start over dialog.**
    - Outcome: React Router with one route per screen; route guards; journey state machine skeleton; Zustand persistence with versioned, validated restore; Start over confirmation dialog.
    - Depends on: I-02b. Status: **Verified**. Sprint: S0c. Spec: `s0c-router-journey`. Verification: on Node 24 only (`node --version` checked first); report in `docs/testing/s0c-verification.md`. Notes: the final tasks of this spec must include a manual reminder to tick parent I-02 only if I-02a, I-02b and I-02c are all ticked.
- [x] **I-14 Bix cutout pipeline.**
  - Outcome: `scripts/bix-cutout/` with crop config, background removal, Apple-logo patch, shadow removal, WebP export without upscaling, alt text; owner-reviewed sprites in `src/assets/bix/`; placeholders used until review passes.
  - Depends on: I-02. Status: **Verified** (owner approved all eight poses on white and soft lilac and four poses on night, 1 December 2026). Sprint: S0d. Spec: `s0d-bix-cutouts`. Verification: on Node 24 only; report in `docs/testing/s0d-verification.md`; decision `docs/decisions/0018-s0d-bix-cutout-choices.md`. Notes: background removal uses `sharp` only (the imgly library is AGPL-3.0). Use sprites through `BixSprite` with `surface="night"` only for friendly-wave, flying-wave, flying and thinking. Follow-ups: brand mark tile and map Bix marker still use placeholders; I-13 and I-07 use the sprites.
- [x] **I-03 Mall dataset foundation.**
  - Outcome: approved blueprint (`mall-data.md`); taxonomy (`categories.json`); authored floor layouts; graph generator; store roster; catalogue; landmarks and aliases; facilities including public stairs; validator; valid and invalid fixtures; scenarios.
  - Depends on: blueprint approval, I-02. Status: Verified. Structure built and verified (schemas, layouts, generator, validator, fixtures, scenarios); the store roster, catalogue, taxonomy, layout and honesty labels were **approved by the owner on 1 December 2026**. Sprint: S1. Spec: `s1-mall-dataset`. Verification: on Node 24 only; report in `docs/testing/s1-verification.md`. Notes: approval-gated workflow in `dataset-engineering.md`; run `validate:data` explicitly. Approval recorded: `status` is `approved` in `stores.json` and `products.json`; `validate:data` passes with 0 warnings. `scripts/author-data/` was deleted by the owner's choice on 3 December 2026; the approved JSON files are the only source (Git history keeps the old tool). Decision 0015.

### Hard engineering challenges (S2, S3)

- [x] **I-04 Multi-floor routing engine.**
  - Outcome: shortest paths with connector costs and preference multipliers; exact stop ordering (up to 8 stops); cheapest facility insertion; checkpoint extraction and templated instructions; rerouting; disconnected-graph handling; unit tests; route calculation under 100 ms.
  - Depends on: I-03. Status: Verified on fixtures and on the approved real graph (S1, `src/domain/routing/real-data.test.ts`); I-03 approved 1 December 2026. Sprint: S2. Spec: `s2-routing-engine`. Verification: on Node 24 only; report in `docs/testing/s2-verification.md`. Notes: multi-agent workflow allowed; Opus review of the algorithm design. Ticked after the I-03 approval; cost values remain proposed defaults, not measured.
- [x] **I-05 3D mall map proof of concept.**
  - Outcome: floors rendered from the layout files; three-quarter camera; active-floor detail; faded or hidden other floors; route line; Bix marker (placeholder allowed); facility markers; side multi-floor view; performance budget check on a mid-range phone; lazy loading; automatic SVG fallback decision and renderer interface.
  - Depends on: I-03, I-04. Status: Verified on the approved data. The owner checked the map on a real phone on 1 December 2026 and reported it works fine (no fps figure recorded, so the SVG fallback is not built). Sprint: S3. Spec: `s3-map-poc`. Verification: on Node 24 only; report in `docs/testing/s3-verification.md`; decision `docs/decisions/0016-s3-map-choices.md`; architecture `docs/architecture/map.md`. Notes: multi-agent workflow allowed. Desktop proxy figures (throttled, software GL): 28.3 fps stacked, 43 fps active-only at 1x. View it at `/map.html` (gallery mode).

### Shopping experience (S4, S5)

- [x] **I-06 AI provider adapter and scripted fallback.**
  - Outcome: adapter interface; Gemini, Netlify AI Gateway, local and scripted adapters; failover order; environment variables as in `ai-and-data-integrity.md`; schemas generated from the taxonomy; 8 s timeouts; bounded retries; rate limiting; AI-call budget logging; local model chosen.
  - Depends on: I-02, I-03 (taxonomy). Status: Verified on fixtures and on the approved real taxonomy (S1, `src/server/ai/real-taxonomy.test.ts`); I-03 approved 1 December 2026. Sprint: S4a. Spec: `s4a-ai-adapter`. Verification: on Node 24 only; report in `docs/testing/s4a-verification.md`. Notes: multi-agent workflow allowed. Ticked after the I-03 approval. The extraction handler is not yet wired to load the taxonomy (S4). No live provider was ever called.
- [x] **I-07 Shopping assistant and editable list (Screens 2, 3).**
  - Outcome: extraction of the fixed demo prompt; clarification (max two rounds); unmatched requests; manual entry; demo list; edit and confirm.
  - Depends on: I-06, I-03. Status: **Verified** (fakes and the demo fallback; no live AI call). Sprint: S4. Spec: `s4-assistant`. Verification: on Node 24 only; report in `docs/testing/s4-verification.md`; decision `docs/decisions/0019-s4-assistant-choices.md`. Notes: taxonomy wiring and the live-provider check moved to I-17 (S6); S5 matches manual (`unknown` category) items by name.
- [x] **I-13 Welcome screen (Screen 1).**
  - Outcome: welcome hero with Bix, Start shopping, Try demo list, midnight theme, error and reduced-motion states.
  - Depends on: I-02, I-14 (or placeholders). Status: **Verified**. Sprint: S4. Spec: `s4-assistant`. Verification: on Node 24 only; report in `docs/testing/s4-verification.md`.
- [x] **I-08 Product discovery and selection (Screen 4).**
  - Outcome: deterministic matching on the taxonomy; attribute and brand ordering; templated explanations; comparison; explicit destination selection; same-store grouping.
  - Depends on: I-03, I-07. Status: **Verified** (automated checks; no AI used). Sprint: S5. Spec: `s5-discovery`. Verification: on Node 24 (Linux); report in `docs/testing/s5-verification.md`; decision `docs/decisions/0020-s5-discovery-choices.md`. Notes: screen reader testing, a human keyboard pass and browsers other than Chromium were not done; product pictures are placeholders until F-04; `stopsFromChoices` has no consumer until S6.

### Location and route (S6)

- [x] **I-09 Starting location resolution (Screen 7).**
  - Outcome: deterministic-first resolution pipeline with AI on a shortlist; confidence handling; candidates; map confirmation; manual fallbacks (landmark list, map tap; no QR).
  - Depends on: I-03, I-05, I-06. Status: **Verified** (automated checks on Node 24; no live AI call). Sprint: S6. Spec: `s6-location-and-route`. Verification: report in `docs/testing/s6-verification.md`; decision `docs/decisions/0021-s6-location-and-route-choices.md`. Notes: AI is asked only for a single probable fuzzy match (spec 4.5 narrowed, decision 0021); no real phone, screen reader or other browsers.
- [x] **I-10 Route summary and planning animation (Screens 8, 5).**
  - Outcome: order, distance, time, preferences (lift, escalator, public stairs), recalculation, progress-linked planning animation.
  - Depends on: I-04, I-08, I-09. Status: **Verified** (automated checks on Node 24; no live AI call). Sprint: S6. Spec: `s6-location-and-route`. Verification: report in `docs/testing/s6-verification.md`; decision `docs/decisions/0021-s6-location-and-route-choices.md`. Notes: planning stages are a timed presentation of one synchronous computation, not separate work; no facility stops yet (S7).

- [ ] **I-17 Wire the real taxonomy into extraction and run a live-provider check.** Split into I-17a and I-17b; the parent stays unticked until I-17b is done.
  - [x] **I-17a Taxonomy and known-id wiring.**
    - Outcome: `netlify/functions/extract.mts` and `health.mts` load the approved real taxonomy (`src/server/ai/taxonomy-source.ts`); `location.mts` passes the known landmark and store ids; tests use the scripted provider only.
    - Depends on: I-06, I-07. Status: **Verified** (offline, scripted provider). Sprint: S6. Spec: `s6-location-and-route`. Verification: `docs/testing/s6-verification.md`.
  - [ ] **I-17b Live-provider check.**
    - Outcome: one live-provider extraction, clarification and location check (own Gemini key first, then the AI Gateway) confirms schema conformance and the scripted fallback; no live model call in tests or CI.
    - Depends on: I-17a. Status: **In progress** (3 Dec 2026): own-key extraction and location checked live on the owner's PC (4 of 5 answered by Gemini and valid; the demo prompt fell back to the recorded answer); a schema bug that blocked every Gemini extraction was fixed; Gemini switched on for production with `gemini-3.5-flash-lite`. Later the same day the own key was disabled by Google (401 ACCOUNT_STATE_INVALID); the Netlify AI Gateway was added as the Gemini fallback (Gemini REST format, decision 0033). Not yet checked: clarification. Report `docs/testing/i17b-live-gemini-check.md`, decision 0032.

### Navigation experience (S7, S8)

- [x] **I-11 Navigation screen and in-journey controls (Screens 9, 10).**
  - Outcome: checkpoint instructions; instruction vs arrival; steps list; I'm somewhere else; skip; change next; facility stop; pause; resume with location confirmation; facility filters; floor transitions; Bix guidance.
  - Depends on: I-04, I-05, I-10. Status: Verified (Initial Mode). Sprint: S7. Spec: `.kiro/specs/s7-navigation`. Report: `docs/testing/s7-verification.md`; decision 0022.
- [x] **I-12 Store checklist and completion (Screens 11, 12).**
  - Outcome: purchase marking; store done; summary; optional "Guide me to an exit".
  - Depends on: I-11. Status: Verified (Initial Mode). Sprint: S8. Spec: `.kiro/specs/s8-checklist-completion`. Report: `docs/testing/s8-verification.md`; decision 0023.

### Quality (S9)

- [ ] **I-15 End-to-end testing and responsive pass.**
  - Outcome: demo scenario end to end; edge cases; mobile viewport; accessibility basics; performance budgets; browser matrix; regression; Initial Mode declared complete by the owner.
  - Depends on: all I- tasks above. Status: In review (Initial Mode). Sprint: S9a. Spec: `.kiro/specs/s9a-quality`. Report: `docs/testing/s9a-verification.md`; decision 0024. Every automated check that can run here passed (ci:build, test:e2e 334 passed, validate:data, check:sizes).
  - S10 added (decision 0025, `docs/testing/s10-verification.md`): tablet project (passes), opt-in Firefox and WebKit projects (could not launch on the dev host: 0 passed, so no cross-browser result exists), Bix sprite on the map, adaptive resolution (proxy still below 30 fps: 21.2 fps at 4x CPU, ratio 1), walking totals that count relocation, the disconnected-route seam. Latest runs: ci:build 107 files and 1072 tests; e2e mobile 170, desktop 168, tablet 169 passed, 0 failed. S12 owner fixes (decision 0034, built on `feature/s12-owner-fixes`, merged to `main` and deployed on 4 December 2026): several products per item, store and visit-only items, the example trip, restaurant stops, facility stickers, the Start point AI note, route-level lazy loading for the in-mall screens. Not ticked because the map frame rate has only a throttled-Chromium proxy (23 fps unthrottled, below the 30 fps budget) and the owner checks are open: real phones, Safari, Firefox, Edge, Samsung Internet, a screen reader, and the owner declaring Initial Mode complete.
- [ ] **I-16 Deployment readiness (deploy only with owner approval).** Parent entry, split into I-16a and I-16b (same sub-entry rule as I-02). Stays open until I-16b is done.
  - [x] **I-16a Local deployment readiness.** Outcome: Netlify config verified locally; env documentation; readiness checklist. Depends on: I-15. Status: Verified (Initial Mode), locally only. Sprint: S10. Spec: `.kiro/specs/s10-initial-gaps`. Report: `docs/testing/s10-verification.md`; `docs/deployment/local-readiness.md`; decision 0025. Verified by `netlify build --offline`, `netlify serve --offline` and a browser journey (0 CSP violations); this is the CLI's local emulation, not Netlify's edge. Nothing was deployed.
  - [ ] **I-16b Preview deploy and Netlify facts (owner step).** Outcome: preview deploy if approved; verify the function timeout, credit quota, rate-limit availability, client IP header, Node runtime and India latency; record them in a decision and `deployment.md` section 13. Depends on: I-16a and the owner's Netlify account. Status: In progress: site `mallwisp-kiroween` live from GitHub `main` (production, commit 78f5153, scripted AI); builds of commits by non-members are blocked on the Free plan; Netlify facts not verified (decision 0030). Sprint: S9b. Skill: `deployment-workflow`. Steps: `docs/deployment/local-readiness.md` section 5.

## Final Mode tasks

Start only after Initial Mode is complete and the whole app is verified. Separate refinement sprints.

- [ ] **F-01 Visual polish and animation.** Rich transitions, floor-transition animation, planning animation, micro-interactions. Also the place for any further design changes after the lock (decision 0009): collect them, show options in the previews, get approval, record a decision. Status: In progress. Bix companion A built, B preview, C and D on hold (spec `.kiro/specs/f1-bix-companion/`, decision 0026, `docs/testing/f1-bix-verification.md`). Motion built and verified locally (ci:build, full e2e 558 passed): screen change, planning scene, lift scene, checkpoint hop and pulse, camera ease, sparkles, micro-interactions, companion cues wired (spec `.kiro/specs/f1-motion/`, decision 0028, `docs/testing/f1-motion-verification.md`; limits: no per-segment route highlight, camera ease is Three-only (no SVG fallback map exists), the companion yields on Store and Navigation; an independent review of the F1 motion sprint was run and APPROVED; the review file was not committed and its five notes are listed in the handover). Stays unticked until the owner decides companion C and D and reviews the motion.
- [ ] **F-02 Original costume characters for Welcome.** Original illustrations (not stock). Status: Proposed.
- [ ] **F-03 Storefront stickers and loading backdrop.** Store sticker set in the approved style; Archist-style backdrop. Status: In progress (sticker part). Sticker options compared, style proposed: detailed storefront by default with the badge at 48px, wired into planning, route, arrival, store and completion (sprint F3, decision 0027, report docs/testing/f3-stickers-verification.md). Loading backdrop not started, so F-03 stays open.
- [ ] **F-04 Product imagery.** Replace category illustrations with licensed or original art. Status: Proposed.
- [ ] **F-05 Optional 3D Bix spike.** Pass criteria in `bix.md`. Status: Deferred.
- [ ] **F-06 Hackathon submission assets.** Video, write-up, Kiro evidence (specs, steering, hooks, decisions, tests, `design/`). Status: In progress (draft only). A draft write-up (`docs/submission/write-up-draft.md`, with a video script outline) and a Kiro evidence index (`docs/submission/kiro-evidence-index.md`) exist and are marked DRAFT. The video and the final write-up are owner steps. Stays unticked.

## Deferred

- Shopping history.
- Multiple malls, retailer integrations, live inventory.
- Accessibility-aware routing beyond the lift, escalator, stairs preference.
- Real-time indoor positioning, shopper card hardware, camera and microphone input.
- Anything out of scope in `product.md` (including QR scanning).

## Open decisions

- ~~Hollow Moon Mall store roster and blueprint approval (I-03).~~ Approved 1 December 2026.
- Local AI model for development (I-06 spec).
- ~~Background-removal library licence (I-14 spec).~~ Resolved: `sharp` only, no AI library (decision 0018).
- Netlify function timeout, credit quota, rate-limit availability and India latency (I-16b).
- ~~Licence (deferred).~~ Resolved 3 Dec 2026: MIT, "Copyright (c) 2026 Charan and mads026 (MallWisp team)"; Plinth-derived styles excluded in `THIRD_PARTY_NOTICES.md` (decision 0031).
- Hackathon publishing rules: checked against https://kiroween.devpost.com/rules on 3 Dec 2026 (decision 0031): repo public, MIT `LICENSE`, `.kiro` committed, `rawfile` branch deleted, reference-mall name removed, Bix originals untracked. Remaining owner items: GitHub About shows the licence; disclose Plinth and AI-generated Bix in the Devpost form.
- Product imagery source (F-04).

## How to continue (hand-off)

0. **The design is locked (decision 0009).** Start the sprints phase: new session, Claude Sonnet 5.5, Spec mode, pick the next task (next: S0a, then S0b and S0c; I-14 is a separate sprint). The handover note `raw_references/2026-11-30_handover.md` is history now.
1. Read `docs/kiro-setup-overview.txt`, then `.kiro/steering/product.md`, `development-workflow.md` and `docs/decisions/`.
2. Make sure you have: Kiro signed in; the `netlify-deployment` power installed; the private reference folders (listed in `.gitignore`) at the same paths. Kiro memories are per user, so rely on the files, not memory.
3. Pick the highest-priority eligible task (dependencies verified) with the `task-implementation` skill.
4. Create one native spec per sprint at `.kiro/specs/s<n>-<slug>/` with a `Roadmap:` header; get approval at requirements, design and tasks; end `tasks.md` with "Update affected documentation" and "Validate sprint and update roadmap".
5. Validate with the `mallwisp-validation` skill; statuses here change only for verified work.
6. Model strategy: Sonnet 5.5 as primary; selective Opus 5.5 for independent reviews and hard problems; memories on; multi-agent only for AI integration, multi-floor navigation and the 3D map.
7. Never deploy or push to a remote without the owner's explicit approval.
