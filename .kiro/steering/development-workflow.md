---
inclusion: always
---

# Development Workflow (core)

Governs how Kiro moves from one task to the next across the whole project. It does not replace native Kiro specs. This always-on file holds the rules every session needs; spec format, mandatory behaviour detail, design-approval levels and credit-saving rules are in `sprint-and-spec-guide.md` (loads automatically when planning or implementing). Plan source: `raw_references/planned_project_workflow/` and `raw_references/locked_decisions/09-roadmap-seed.md`.

## 1. Project stages

| Stage | What happens |
|---|---|
| 1. Initial phase (plan only) | Lock the product (`product.md`); create steering, skills, hooks; lock whole-website wireframes and common components with static previews (`web-architect.md`) |
| 2. Master task list | `docs/roadmap.md`: the whole app broken into tasks, high to low priority, Initial section and Final section |
| 3. Spec-driven sprints | Pick task(s), run a native spec, produce working output, pick the next |
| 4. Deployment | Netlify with `deployment.md` rules applied to the code from the start; owner approval required |

The owner completes stages 1 and 2 and the first sprints of stage 3, then hands over to the second team member. Everything needed to continue lives in `docs/roadmap.md`, the steering files and `docs/decisions/`. Hand-off checklist: Kiro memories are stored per user, so the second member does not inherit them (all decisions must be in files); the second member installs the `netlify-deployment` power and receives the private reference folders listed in `.gitignore` at the same paths.

## 2. Overall approach

- Understand the whole application before implementing; clarify doubts before proceeding; lock features and designs screen by screen; do not invent product, architecture, design or data decisions.
- Build feature by feature; each completed increment contributes to one integrated, working application.
- Build and test early the two hardest challenges: the multi-floor navigation engine and the 3D mall representation.
- Complete essential functionality before add-ons; defer high-effort, low-impact work.
- **Source of truth order:** (1) the steering files in `.kiro/steering/` (live authority; `product.md` for behaviour) together with accepted records in `docs/decisions/`; (2) approved specs; (3) existing code conventions; (4) new proposals, which need approval. `raw_references/project_idea.md` and `raw_references/locked_decisions/` are historical inputs that seeded the steering: consult them for background, but when they disagree with steering, steering wins. If two live sources conflict, say so and ask.

## 3. Lifecycle

1. **Roadmap:** `docs/roadmap.md` holds all approved tasks in priority order (rules: `project-planning.md`). The owner approves any change to the order; Kiro may propose changes for dependencies or blockers with a reason.
2. **Sprint selection:** one or several related tasks forming a coherent, testable deliverable. Do not combine unrelated tasks for convenience. Use the `task-implementation` skill.
3. **Native Kiro spec** under `.kiro/specs/s<n>-<slug>/` (for example `s2-routing-engine`): `requirements.md`, `design.md`, `tasks.md`. The requirements header lists the roadmap IDs it covers (for example `Roadmap: I-04`). `tasks.md` always ends with a "Validate sprint and update roadmap" task. Separate owner approval at each stage. No implementation before all three are approved.
4. **Design approval for UI work:** wireframe, styled static preview with mock data, then functional implementation, skipping levels the locked design already covers (details in `sprint-and-spec-guide.md`; skill: `design-reference-to-ui`).
5. **Implementation** in the active mode (Initial or Final).
6. **Validation** (`mallwisp-validation` skill): targeted tests per task, integration per sprint, regression at milestones.
7. **Review and corrections** with the owner.
8. **Documentation and roadmap** per `documentation-governance.md`. When the final "Validate sprint and update roadmap" task completes with passing validation, the `update-task-checkbox` hook updates the matching `docs/roadmap.md` entries.
9. **Next sprint.**

Minor fixes use a lightweight process: understand, make the targeted change, run relevant tests, report. If a "minor" fix reveals a larger architectural or product issue, stop and clarify.

## 4. Modes

- **Initial Mode:** implement all essential functionality; consistent medium-quality design; medium animation; focus on working features and integration; preserve previously working features.
- **Final Mode:** begins only after Initial Mode is complete and the whole application is verified; separate refinement sprints and specs; high-quality animation, richer interactions, better responsive polish; preserve all functionality; do not rewrite Initial Mode history.

## 5. Whole-application integrity

Always consider how a change affects the existing application. Preserve approved functionality, design consistency, shared components, screen navigation, data integrity and the AI boundaries. A completed task must fit the overall product, not stand alone as a demo.

## 6. Model and session strategy

- Primary model: **Claude Sonnet 5.5** (about 1.3x credits). Effort: high for initial analysis and important reviews; medium for routine sprint work.
- **Claude Opus 5.5** (about 2x credits): use selectively for independent reviews of product or architecture and for genuinely difficult engineering problems.
- Session strategy: one coherent session per independent spec or sprint. Keep requirements, design and tasks approvals and the initial implementation together in that session.
- Memories: ON throughout development.
- Multi-agent workflows: OFF by default. Turn ON for complex AI integration, the complex multi-floor navigation system, and the 3D mall representation while building them.

## 7. Documentation, progress and efficiency

Follow `documentation-governance.md`. Never mark incomplete or unverified work complete. Preserve important decisions and history. Avoid unnecessary planning, repeated analysis and expensive validation for trivial changes; use targeted tests during development and broader regression at milestones.

## 8. Deployment gate

Nothing is deployed, and no production infrastructure is changed, without the owner's explicit approval (`deployment.md`, skill `deployment-workflow`).

## Related files and references

| File | Why it is referenced |
|---|---|
| `sprint-and-spec-guide.md` | Spec format, mandatory behaviour, design approval levels, credit rules |
| `project-planning.md`, `docs/roadmap.md` | Roadmap rules and the master task list |
| `product.md`, `design-system.md`, `bix.md` | Inputs for specs |
| `engineering-standards.md`, `engineering-practices.md`, `ai-and-data-integrity.md`, `dataset-engineering.md`, `deployment.md` | Technical rules for specs |
| `documentation-governance.md` | Documentation updates |
| `web-architect.md` | Website structure planning (full mode in Stage 1, change mode afterwards) |
| `.kiro/skills/` | `product-discovery-and-decision`, `design-reference-to-ui`, `task-implementation`, `mallwisp-validation`, `deployment-workflow` |
| `.kiro/hooks/` | `update-task-checkbox`, `validate-dataset-on-change` |
