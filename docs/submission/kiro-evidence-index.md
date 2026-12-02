# MallWisp: Kiro evidence index (DRAFT)

**DRAFT.** Status: draft for the owner (roadmap F-06). One line per artefact, linked to the file. Nothing here claims more than the verification reports in `docs/testing/`. Reference material that belongs to others is git-ignored and is not listed.

## Steering files (`.kiro/steering/`)

| File | What it governs |
|---|---|
| [`ai-and-data-integrity.md`](../../.kiro/steering/ai-and-data-integrity.md) | AI responsibilities, output validation, provider adapter, landmark resolution and data trust rules |
| [`bix.md`](../../.kiro/steering/bix.md) | Bix identity, approved poses, asset pipeline, placement and companion rules |
| [`dataset-engineering.md`](../../.kiro/steering/dataset-engineering.md) | How datasets are modelled, generated, validated and approved |
| [`deployment.md`](../../.kiro/steering/deployment.md) | Netlify-first, portable deployment rules and the owner approval gate |
| [`design-system.md`](../../.kiro/steering/design-system.md) | Tokens, press motif, typography, colour, accessibility (always on) |
| [`design-system-components.md`](../../.kiro/steering/design-system-components.md) | Component specifications derived from Plinth |
| [`design-system-screens.md`](../../.kiro/steering/design-system-screens.md) | Per-screen conventions, map visual language, stickers, motion catalogue |
| [`development-workflow.md`](../../.kiro/steering/development-workflow.md) | Lifecycle, modes and source-of-truth order (always on) |
| [`documentation-governance.md`](../../.kiro/steering/documentation-governance.md) | Where documentation lives and who owns it |
| [`engineering-practices.md`](../../.kiro/steering/engineering-practices.md) | Layout, routing, domain algorithms, testing, budgets, build gates |
| [`engineering-standards.md`](../../.kiro/steering/engineering-standards.md) | Locked stack and core code rules (always on) |
| [`mall-data.md`](../../.kiro/steering/mall-data.md) | Hollow Moon Mall blueprint: floors, ID schemes, units, travel costs |
| [`product.md`](../../.kiro/steering/product.md) | Approved product behaviour, screens, journey and acceptance criteria |
| [`project-planning.md`](../../.kiro/steering/project-planning.md) | Rules for the master task list in `docs/roadmap.md` |
| [`sprint-and-spec-guide.md`](../../.kiro/steering/sprint-and-spec-guide.md) | Spec format, approval levels, credit rules, Kiro evidence |
| [`web-architect.md`](../../.kiro/steering/web-architect.md) | Whole-site structure planning, wireframes and design lock |

## Skills (`.kiro/skills/`)

| Skill | Use |
|---|---|
| [`deployment-workflow`](../../.kiro/skills/deployment-workflow/SKILL.md) | Prepare or run a Netlify deploy, only when the owner asks |
| [`design-reference-to-ui`](../../.kiro/skills/design-reference-to-ui/SKILL.md) | Reproduce a supplied reference or new component in the Plinth-based system |
| [`mallwisp-validation`](../../.kiro/skills/mallwisp-validation/SKILL.md) | Verify features, sprints and the whole app (tests, journeys, data, AI output) |
| [`product-discovery-and-decision`](../../.kiro/skills/product-discovery-and-decision/SKILL.md) | Clarify and lock requirements and project decisions |
| [`task-implementation`](../../.kiro/skills/task-implementation/SKILL.md) | Pick the next roadmap task, run it through a native spec, implement it |

## Hooks (`.kiro/hooks/`)

| Hook | Behaviour |
|---|---|
| [`update-task-checkbox.json`](../../.kiro/hooks/update-task-checkbox.json) | After a spec task completes, confirms its checkbox; after the final validate task it updates the roadmap entries |
| [`validate-dataset-on-change.json`](../../.kiro/hooks/validate-dataset-on-change.json) | Runs `validate:data` when a JSON file in `data/` is saved |

## Specs (`.kiro/specs/`, each with requirements, design and tasks)

| Folder | Roadmap | Subject |
|---|---|---|
| [`f1-bix-companion`](../../.kiro/specs/f1-bix-companion/) | F-01 part | Bix companion option A, option B preview |
| [`f1-motion`](../../.kiro/specs/f1-motion/) | F-01 part | Motion catalogue implementation |
| [`f3-storefront-stickers`](../../.kiro/specs/f3-storefront-stickers/) | F-03 part | Storefront sticker options and wiring |
| [`s0a-scaffold-tooling`](../../.kiro/specs/s0a-scaffold-tooling/) | I-02a | Project scaffold and tooling |
| [`s0b-tokens-shell`](../../.kiro/specs/s0b-tokens-shell/) | I-02b | Design tokens, fonts, icons, app shell, gallery |
| [`s0c-router-journey`](../../.kiro/specs/s0c-router-journey/) | I-02c | Router, journey state machine, persistence, dialogs |
| [`s0d-bix-cutouts`](../../.kiro/specs/s0d-bix-cutouts/) | I-14 | Bix cutout script and sprites |
| [`s1-mall-dataset`](../../.kiro/specs/s1-mall-dataset/) | I-03 | Mall dataset, layout generator, validator |
| [`s10-initial-gaps`](../../.kiro/specs/s10-initial-gaps/) | I-15 gaps, I-16a | Tablet tests, Bix map marker, frame-rate work, README, local Netlify checks |
| [`s2-routing-engine`](../../.kiro/specs/s2-routing-engine/) | I-04 | Multi-floor routing engine, stop order, checkpoints |
| [`s3-map-poc`](../../.kiro/specs/s3-map-poc/) | I-05 | 3D map proof of concept |
| [`s4-assistant`](../../.kiro/specs/s4-assistant/) | I-07, I-13 | Welcome, assistant and editable list |
| [`s4a-ai-adapter`](../../.kiro/specs/s4a-ai-adapter/) | I-06 | AI provider adapter, failover, scripted fallback |
| [`s5-discovery`](../../.kiro/specs/s5-discovery/) | I-08 | Discovery, comparison and destination selection |
| [`s6-location-and-route`](../../.kiro/specs/s6-location-and-route/) | I-09, I-10, I-17a | Start location, planning screen, route summary |
| [`s7-navigation`](../../.kiro/specs/s7-navigation/) | I-11 | Navigation and in-journey controls |
| [`s8-checklist-completion`](../../.kiro/specs/s8-checklist-completion/) | I-12 | Store checklist and completion |
| [`s9a-quality`](../../.kiro/specs/s9a-quality/) | I-15 | End-to-end, accessibility, performance proxy |

## Decision records (`docs/decisions/`)

| Record | Title |
|---|---|
| [0001](../decisions/0001-final-review-decisions.md) | Final review of steering, skills and hooks |
| [0002](../decisions/0002-web-architect-auto-mode.md) | web-architect.md becomes auto inclusion |
| [0003](../decisions/0003-page-frame-1180.md) | Locked page frame: centred 1180px column on white |
| [0004](../decisions/0004-screen-design-choices-round-1.md) | Screen design choices, round 1 |
| [0005](../decisions/0005-screen-design-choices-round-2.md) | Screen design choices, round 2 |
| [0006](../decisions/0006-route-and-done-final-styling.md) | Route summary and completion styling |
| [0007](../decisions/0007-design-folder-as-visual-target.md) | The design/ folder is the visual target (copy, never link) |
| [0008](../decisions/0008-header-selected-card-navigation-theme.md) | Header bar colour, selected card colour, Navigation theme |
| [0009](../decisions/0009-design-lock.md) | Design lock |
| [0010](../decisions/0010-split-i-02-into-sub-entries.md) | Split roadmap task I-02 into sub-entries I-02a, I-02b, I-02c |
| [0011](../decisions/0011-s0b-token-font-icon-gallery-choices.md) | S0b token, font, icon and Gallery packaging choices |
| [0012](../decisions/0012-s0c-router-journey-choices.md) | S0c router, journey state, persistence, dialog and placeholder choices |
| [0013](../decisions/0013-s2-routing-engine-choices.md) | S2 routing engine choices |
| [0014](../decisions/0014-s4a-ai-adapter-choices.md) | S4a AI adapter choices |
| [0015](../decisions/0015-s1-mall-dataset-choices.md) | S1 mall dataset choices |
| [0016](../decisions/0016-s3-map-choices.md) | S3 map choices |
| [0017](../decisions/0017-s4a-review-fixes.md) | S4a review fixes |
| [0018](../decisions/0018-s0d-bix-cutout-choices.md) | S0d Bix cutout choices |
| [0019](../decisions/0019-s4-assistant-choices.md) | S4 assistant, welcome and list choices |
| [0020](../decisions/0020-s5-discovery-choices.md) | S5 discovery and selection choices |
| [0021](../decisions/0021-s6-location-and-route-choices.md) | S6 start location, planning and route summary choices |
| [0022](../decisions/0022-s7-navigation-choices.md) | S7 navigation choices (Screens 9 and 10) |
| [0023](../decisions/0023-s8-checklist-completion-choices.md) | S8 store checklist and completion choices (Screens 11 and 12) |
| [0024](../decisions/0024-s9a-quality-choices.md) | S9a end-to-end testing and responsive pass choices |
| [0025](../decisions/0025-s10-initial-gaps-choices.md) | S10 choices (closing the Initial Mode gaps) |
| [0026](../decisions/0026-f1-bix-companion-choices.md) | F1 choices (Bix companion) |
| [0027](../decisions/0027-f3-storefront-stickers-choices.md) | F3 choices (storefront stickers) |
| [0028](../decisions/0028-f1-motion-choices.md) | F1 choices (motion) |

## Verification reports (`docs/testing/`)

| Report | Subject |
|---|---|
| [`f1-bix-verification.md`](../testing/f1-bix-verification.md) | F1 verification: Bix companion (roadmap F-01, part) |
| [`f1-motion-verification.md`](../testing/f1-motion-verification.md) | F1 verification: motion (roadmap F-01, motion part) |
| [`f1-semantic-review.md`](../testing/f1-semantic-review.md) | Bix companion (F-01 part): option A in app, option B dev preview |
| [`f3-stickers-verification.md`](../testing/f3-stickers-verification.md) | F3 verification: storefront stickers (roadmap F-03, part) |
| [`s0a-verification.md`](../testing/s0a-verification.md) | S0a Verification Report |
| [`s0b-verification.md`](../testing/s0b-verification.md) | S0b Verification Report |
| [`s0c-verification.md`](../testing/s0c-verification.md) | S0c Verification Report |
| [`s0d-verification.md`](../testing/s0d-verification.md) | S0d Verification Report |
| [`s1-verification.md`](../testing/s1-verification.md) | S1 Verification Report |
| [`s10-cross-browser.md`](../testing/s10-cross-browser.md) | S10 tablet and cross-browser e2e |
| [`s10-verification.md`](../testing/s10-verification.md) | S10 verification: closing the Initial Mode gaps, roadmap I-15 and I-16a |
| [`s2-verification.md`](../testing/s2-verification.md) | S2 Verification Report |
| [`s3-verification.md`](../testing/s3-verification.md) | S3 Verification Report |
| [`s4-verification.md`](../testing/s4-verification.md) | S4 Verification Report |
| [`s4a-verification.md`](../testing/s4a-verification.md) | S4a Verification Report |
| [`s5-verification.md`](../testing/s5-verification.md) | S5 Verification Report |
| [`s6-verification.md`](../testing/s6-verification.md) | S6 Verification Report |
| [`s7-verification.md`](../testing/s7-verification.md) | S7 verification: navigation (Screens 9 and 10), roadmap I-11 |
| [`s8-verification.md`](../testing/s8-verification.md) | S8 verification: store checklist and completion (Screens 11 and 12), roadmap I-12 |
| [`s9a-verification.md`](../testing/s9a-verification.md) | S9a verification: end-to-end testing and responsive pass, roadmap I-15 |

## Design evidence

| Folder | Contents |
|---|---|
| [`design/wireframes/`](../../design/wireframes/) | Approved wireframes (design lock, decision 0009) |
| [`design/previews/`](../../design/previews/) | Styled static previews, the visual target (decision 0007) |

## Other

| File | Purpose |
|---|---|
| [`docs/roadmap.md`](../roadmap.md) | Master task list with statuses and "How to continue" |
| [`docs/kiro-setup-overview.txt`](../kiro-setup-overview.txt) | Index of the Kiro files |
| [`README.md`](../../README.md) | Setup, scripts, credits |
