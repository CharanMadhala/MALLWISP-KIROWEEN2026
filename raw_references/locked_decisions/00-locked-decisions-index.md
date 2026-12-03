# MallWisp - Locked Decisions Index

> **FROZEN SNAPSHOT.** This folder records the decisions of the 29 November 2026 planning session. It is not updated any more. The live source of truth is now the steering files in `.kiro/steering/` plus the records in `docs/decisions/`. Later changes (for example public stairs, the revised demo prompt, provider variable names) are in `docs/decisions/0001-final-review-decisions.md`. Where this folder and steering disagree, steering wins.

Status: locked in the planning session of 29 November 2026. These files were the input for building the steering files, skills, hooks and roadmap. They override `raw_references/project_idea.md` only where listed below.

## 1. Precedence

1. This folder (`raw_references/locked_decisions/`) wins over `project_idea.md` and over the older notes in `steering_file_building_explanation/` wherever they conflict.
2. `project_idea.md` remains the source for everything not overridden here.
3. Raw reference files are never edited. Overrides are recorded here and later in `docs/decisions/`.

## 2. What overrides `project_idea.md`

| Topic | `project_idea.md` said | Locked decision |
|---|---|---|
| Demo mall | A real Bengaluru mall | **Hollow Moon Mall**, a fictional mall. The real mall is a layout reference only and is never named in the UI. |
| Floors | Not fixed | **Five floors**: LGF, UGF, FF, SF, TF (TF = food court + theatre). |
| QR checkpoints | Simulated or demo picker | **Out of scope entirely.** Manual confirmations only. No QR scanning, no simulated scan button. |
| Brand names | Prototype data | Real brand names as plain text only, no logos, labelled "prototype data, not affiliated". Nike and Adidas stores are added. |
| Hosting | Render / MongoDB Atlas "possible" | **Netlify primary**, portable fallback (Render). No database. |
| Tech stack | Open decisions (section 21) | Locked in `04-tech-stack-and-architecture.md`. |
| Design direction | Dark midnight, cyan/purple glow | Plinth structure with a MallWisp palette (`02-design-direction.md`). |
| Bix colours | Blue body, turquoise wings | The supplied 3D renders are canonical: indigo-violet body, violet wings, cream belly, glasses (`03-bix-decisions.md`). |
| Steering file list | 6 files | 16 steering files (3 always, 12 auto, 1 manual), 5 skills, 2 hooks (`08-steering-skills-hooks-map.md`; current list in `docs/kiro-setup-overview.txt`). |

## 3. Files in this folder

| File | Purpose | Feeds |
|---|---|---|
| `01-product-understanding.md` | Confirmed product understanding and screen list | `product.md` |
| `02-design-direction.md` | Visual direction, palette proposal, mall visual references | `design-system.md`, `web-architect.md` |
| `03-bix-decisions.md` | Bix pose map, asset pipeline, animation limits | `bix.md` |
| `04-tech-stack-and-architecture.md` | Locked stack and architecture | `engineering-standards.md` |
| `05-deployment-netlify.md` | Netlify facts, rules, portability | `deployment.md` |
| `06-ai-and-data-integrity.md` | AI boundaries, provider adapter, validation | `ai-and-data-integrity.md` |
| `07-mall-data-blueprint.md` | Hollow Moon Mall blueprint (proposed) | `mall-data.md`, `dataset-engineering.md` |
| `08-steering-skills-hooks-map.md` | Modes, links, skills, hooks, naming | all `.kiro/` files |
| `09-roadmap-seed.md` | Stages, model strategy, priorities, hand-off | `project-planning.md`, `development-workflow.md`, `docs/roadmap.md` |

## 4. Naming conventions

- Hyphens in all new file names (`development-workflow.md`, `web-architect.md`).
- `project-planning.md` replaces the older `task-prioritisation.md` (merged).
- The master task list lives at `docs/roadmap.md`. The sketch in `planned_project_workflow/` calls it "master task list"; they are the same document.
- The hook in the sketch ("update task list") is the hook named `update-task-checkbox`.

## 5. Team and hand-off

- Two members. The owner completes Stage 1, Stage 2 and the first sprints of Stage 3, then hands over to the second member.
- Therefore the roadmap, development workflow and decision log must be self-sufficient: a new person must be able to continue from them without a verbal briefing.

## 6. Items still pending approval

- Exact palette hex values (preview and approve before the design system is treated as final).
- Hollow Moon Mall store roster and landmark blueprint (approve before any JSON dataset is generated).
- Product imagery source (category illustrations at first; real art later).
- Original costume-character illustrations for the welcome screen (Final Mode).
- Netlify function timeout and India-region latency (verify before any deploy).
- Which local model runs AI locally for development (decided in the AI sprint spec, depends on hardware).
