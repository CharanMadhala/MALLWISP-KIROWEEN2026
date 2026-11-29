---
inclusion: auto
name: sprint-and-spec-guide
description: Detailed MallWisp sprint and spec guidance: feature specification format, mandatory Kiro behaviour, three-level design approval, Initial and Final Mode detail, credit-efficiency rules, hook limitations, Kiro evidence for the hackathon. Use when creating or reviewing a spec, planning a sprint, or implementing an approved task.
---

# Sprint and Spec Guide (detail)

Companion to `development-workflow.md`. Sources: master plan sections 14-17 and 24, `raw_references/steering_file_building_explanation/remaining_skills.txt`, `split_decision.txt` and `additional.txt`.

## 1. Spec stages and references

Each sprint gets one native Kiro spec. Do not build custom templates that replace native specs.

**Naming and traceability (required):**
- Folder: `.kiro/specs/s<n>-<slug>/`, using the sprint number from `docs/roadmap.md` (for example `.kiro/specs/s2-routing-engine/`).
- The first lines of `requirements.md` state `Roadmap: <IDs>` (for example `Roadmap: I-04`) and the active mode (Initial or Final).
- `tasks.md` always ends with two tasks: "Update affected documentation" and **"Validate sprint and update roadmap"** (run the `mallwisp-validation` checks for this sprint; this is the task the `update-task-checkbox` hook acts on).
- Dataset sprints also include an explicit `npm run validate:data` step.

| Stage | Contents | Reference only what is relevant |
|---|---|---|
| Requirements | Scope, user stories, expected behaviour, acceptance criteria | `product.md`, `development-workflow.md`, `ai-and-data-integrity.md` (AI and data features) |
| Design | Architecture, components, data flow, screen design, error handling | `product.md`, `design-system*.md`, `bix.md`, `engineering-standards.md`, `engineering-practices.md`, `ai-and-data-integrity.md`, `dataset-engineering.md`, `mall-data.md`, `deployment.md` |
| Tasks | Ordered implementation steps with verification | `development-workflow.md`, `engineering-practices.md`, `documentation-governance.md`, `mallwisp-validation` skill |

Separate owner approval for requirements, design and tasks. Do not use a quick one-pass spec for complex features with unresolved product or architecture decisions. Native `design.md` covers technical design; **visual design approval is an extra gate** (section 4).

## 2. Feature specification outline

Use these headings inside the native spec documents (requirements and design carry sections 1-10; tasks carry 11-13):

1. Objective: what the feature must achieve.
2. User problem.
3. User flow: step-by-step interaction.
4. Functional requirements.
5. UI/UX requirements: layout, components, interactions.
6. Data requirements: inputs, outputs, structures.
7. AI responsibilities: what AI does and must not do.
8. Edge cases: failure scenarios and expected behaviour.
9. Acceptance criteria: testable conditions.
10. Dependencies: related modules and prerequisites.
11. Implementation tasks: small, verifiable.
12. Testing: unit, integration, manual cases.
13. Completion status: not started, in progress, blocked, completed.

## 3. Suggested feature specs (sprint candidates)

Shopping assistant and list extraction; product discovery and comparison; mall dataset and configuration; landmark-based start resolution; navigation graph and route optimisation; checkpoint-based navigation; interactive multi-floor map; session progress, pause and resume; Bix and visual design system. Group only related items. The authoritative breakdown is `docs/roadmap.md`.

## 4. Design approval levels

Lock the overall visual direction once (the Plinth-based design system and wireframes). Then approve individual screens or related groups using lightweight prototypes.

| Level | Created | Cost |
|---|---|---|
| 1. Wireframe | Layout, placement, hierarchy | Lowest |
| 2. Styled preview | Real colours, type and components with mock data | Low |
| 3. Functional implementation | Working interactions, backend | Highest |

Use level 1 only when layout is uncertain; otherwise go straight to level 2. For comparing alternatives, build one static preview page with mock data showing all options side by side (no backend, no animation, no complex interaction). Sequence per UI feature: requirements approval, visual design approval, technical design approval, tasks approval, implementation, validation.

## 5. Mandatory behaviour

1. Clarify before proceeding when there is ambiguity, conflict or missing essential information.
2. Do not invent product, architecture, design or technical decisions.
3. Do not start implementation before the relevant spec is approved.
4. Explain material trade-offs before recommending an approach.
5. Prefer the smallest useful implementation.
6. Do not modify unrelated features or regenerate whole sections without reason.
7. Preserve existing functionality during visual changes.
8. Keep approved decisions separate from proposals.
9. Update progress only when work is actually completed and verified.
10. Report assumptions, limitations, test results and incomplete work.
11. Keep future scope separate from required scope; prioritise a working, polished end-to-end product over complexity.
12. If implementation conflicts with the master plan or locked decisions, stop and ask; never silently override.

## 6. Initial Mode and Final Mode in detail

| Initial Mode | Final Mode |
|---|---|
| Working functionality, all essential features | Visual refinement |
| Medium-quality, consistent design | High-quality design |
| Medium animation | Advanced animation |
| Functional integration | Polished interactions and transitions |
| Minimal unnecessary complexity | Preserve all existing functionality |

Both follow: understand the task, check fit with the application, propose low-cost design alternatives where design is not locked (static frontends allowed), get design approval, implement, validate, present results. Final Mode starts only after Initial Mode completes and the entire app is verified, as separate refinement sprints.

## 7. Credit-efficiency rules

- Use static frontend mockups before implementing complex functionality.
- Give Kiro one bounded feature or task at a time; reuse approved components and code.
- Avoid repeated full-application redesigns; never regenerate a whole screen to change one component.
- Review generated requirements and designs before implementation.
- Ask Kiro to inspect existing code before modifying it.
- Avoid unnecessary libraries or infrastructure.
- Validate each meaningful feature before building dependent work.
- Keep prompts focused; do not paste the whole plan repeatedly.
- Do not create alternatives for locked designs; keep approved designs as references; use mock data for previews and avoid backend work during design comparison.
- Do not repeatedly ask Kiro to explain documented decisions; use screenshots and targeted feedback instead of long design discussions.
- Use the predefined demo scenario to avoid unpredictable demos.

## 8. Hooks: limits and usage

Hook triggers vary by Kiro surface: configure hooks for the surface actually used (the IDE supports file and task triggers). Hooks should prompt a review or perform a bounded update after meaningful events, never rewrite progress or lessons learned after every message. Current hooks:
- `update-task-checkbox` (after each spec task completes): confirms the task's checkbox in `tasks.md`; when the completed task is the final "Validate sprint and update roadmap" task and validation passed, it updates the roadmap entries listed in the spec's `Roadmap:` header.
- `validate-dataset-on-change` (after a data JSON file is saved): runs `npm run --if-present validate:data`. It may not fire for files Kiro writes itself, so dataset tasks still run validation explicitly.
Session reminders and lint-on-every-save hooks were deliberately not created.

## 9. Kiro evidence for the hackathon

Preserve: steering files; feature specs; requirements and acceptance criteria; architecture and task plans; hooks and automated validation; important implementation decisions; testing results; lessons learned. Judges value creative solutions that work, disciplined use of Kiro capabilities, clean interfaces and strong presentation.

## Related files and references

| File | Why it is referenced |
|---|---|
| `development-workflow.md` | Always-on lifecycle and mode summary |
| `project-planning.md`, `docs/roadmap.md` | Task source |
| `product.md`, `design-system*.md`, `bix.md` | Spec inputs |
| `engineering-standards.md`, `engineering-practices.md` | Technical standards |
| `documentation-governance.md` | Documentation updates |
| `.kiro/skills/task-implementation/SKILL.md`, `design-reference-to-ui/SKILL.md`, `mallwisp-validation/SKILL.md` | Skills that execute these steps |
