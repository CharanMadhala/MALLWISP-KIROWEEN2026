# 08 - Steering, Skills and Hooks Map (Locked)

## 1. Steering files (`.kiro/steering/`)

| File | Inclusion | Owns |
|---|---|---|
| `product.md` | auto | Product requirements, screens, journeys, acceptance criteria |
| `design-system.md` | always | Visual identity, tokens, components, states, responsive, motion, accessibility |
| `bix.md` | auto | Bix identity, poses, asset pipeline, animation limits |
| `web-architect.md` | manual | Initial website design workflow (screen inventory, wireframes, components, previews) |
| `engineering-standards.md` | always | Architecture, code quality, testing, security, performance, credit efficiency |
| `development-workflow.md` | always | Sprint lifecycle, specs, modes, model strategy, minor fixes |
| `project-planning.md` | auto | Master task list rules, prioritisation, stages, Initial vs Final Mode |
| `ai-and-data-integrity.md` | auto | AI boundaries, validation, landmark and catalogue integrity |
| `dataset-engineering.md` | auto | Dataset rules, modelling, provenance, validation workflow |
| `mall-data.md` | auto | Hollow Moon Mall blueprint (floors, IDs, scale, domains) |
| `deployment.md` | auto | Netlify rules, portability, environment, readiness |
| `documentation-governance.md` | auto | Documentation structure, ownership, update discipline |

Always-on files (3) must stay short to save context. Detail is placed in auto companion files added later at the owner's request (rich-content pass):

| Companion file | Inclusion | Holds |
|---|---|---|
| `design-system-components.md` | auto | Full Plinth component specs, MallWisp components, state matrix |
| `design-system-screens.md` | auto | Per-screen conventions, map visual language, storefront stickers, motion catalogue |
| `engineering-practices.md` | auto | Layout, testing, performance, API, Git, dependencies, configuration |
| `sprint-and-spec-guide.md` | auto | Spec outline, mandatory behaviour, design approval levels, credit rules |

Total steering files: 16 (3 always, 12 auto, 1 manual).

## 2. Skills (`.kiro/skills/<name>/SKILL.md`)

Format verified against Kiro docs: YAML frontmatter with `name` (matches folder, lowercase and hyphens) and `description`; instructions in the body; optional `references/`.

| Skill | Activates for |
|---|---|
| `product-discovery-and-decision` | New features, requirement changes, decision clarification, locking requirements |
| `design-reference-to-ui` | A supplied visual reference, a new UI element, locking or revising a design |
| `task-implementation` | Picking the next task or sprint, implementing an approved feature |
| `mallwisp-validation` | After a sprint or milestone, whole-app checks |
| `deployment-workflow` | Any request to deploy or prepare a deploy; follows `deployment.md` and the Netlify power; requires owner approval |

`deployment-workflow` comes from the owner's hand-drawn Stage 1 sketch. It is a thin skill that defers to `deployment.md`.

## 3. Hooks (`.kiro/hooks/`)

| Hook | Trigger | Action |
|---|---|---|
| `update-task-checkbox` | After a spec task is completed | Mark the matching checkbox in the active spec `tasks.md` and the matching master task list entry in `docs/roadmap.md`, only if verified |
| `validate-dataset-on-change` | A data JSON file is saved | Run `npm run --if-present validate:data` |

Not created: session-reminder hook, lint-on-every-save hook (credit waste, redundant with always steering).

## 4. Linking rules

- `#[[file:...]]` is used only where the target is short or has the same inclusion mode. Otherwise reference by plain path.
- `engineering-standards.md` includes `deployment.md`. `deployment.md` references engineering by plain path (no loop).
- Every steering file ends with a `Related files and references` table.
- Every skill names the steering files it follows and the skills it hands off to.
- Skills do not copy steering text.

## 5. Corrections to the raw notes

- Paths say `raw_references/`, not `source/raw_ references`.
- Hyphens, not underscores.
- Remove Manrope and "light-first indigo/amber" from `additional.txt`; Plinth direction governs.
- Remove every QR mention.
- `task-prioritisation.md` becomes `project-planning.md`.
- Rive is not selected.

## 6. Linking graph

product -> design-system -> bix; product -> ai-and-data-integrity -> dataset-engineering -> mall-data; deployment -> engineering-standards; development-workflow -> project-planning -> docs/roadmap.md -> task-implementation skill -> mallwisp-validation skill; web-architect -> design-system and design-reference-to-ui; documentation-governance applies to all.
