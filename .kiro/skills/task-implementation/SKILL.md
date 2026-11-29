---
name: task-implementation
description: Pick the next MallWisp task or sprint from docs/roadmap.md, run it through a native Kiro spec (requirements, design, tasks) and implement it in Initial or Final Mode. Use when the user asks to proceed with the next task, pick a sprint, or implement an approved feature or significant change.
---

# Task Implementation

## Purpose

Coordinate the complete task-to-sprint-to-spec-to-implementation lifecycle. It is the bridge between the master roadmap and Kiro's native spec-driven development, and it connects to the validation skill.

## When to activate

- The owner asks Kiro to pick or proceed with the next task.
- Kiro is asked to select the next sprint from the master roadmap.
- The owner requests implementation of an approved feature or significant change.

For genuine minor fixes use the lightweight path in section F rather than a full spec.

## Inputs and outputs

- **Input:** `docs/roadmap.md`, the approved steering files, locked designs.
- **Output:** a sprint proposal; a native spec (requirements, design, tasks) with separate approvals; an implemented, validated increment; updated roadmap and documentation; a report with known limitations.

## Steering to follow

`.kiro/steering/development-workflow.md`, `sprint-and-spec-guide.md`, `project-planning.md`, `product.md`, `design-system*.md`, `bix.md`, `engineering-standards.md`, `engineering-practices.md`, `documentation-governance.md`, and where relevant `ai-and-data-integrity.md`, `dataset-engineering.md`, `mall-data.md`, `deployment.md`. Skills: `mallwisp-validation` (verify), `design-reference-to-ui` (UI design), `product-discovery-and-decision` (unclear requirements), `deployment-workflow` (only on a deploy request). Roadmap: `docs/roadmap.md`.

## A. Task selection

1. Read `docs/roadmap.md`.
2. Identify the highest-priority eligible task (dependencies verified).
3. Consider dependencies, blockers, effort and related tasks.
4. Decide whether one task or several related tasks should form the sprint. Do not combine unrelated tasks to make a bigger sprint.
5. Explain the proposed scope and get approval.
6. Kiro may propose priority changes for dependencies or blockers, with the reason; the owner approves before the approved order changes.

## B. Spec-driven development (native Kiro specs only)

1. Create the sprint spec at `.kiro/specs/s<n>-<slug>/` with `requirements.md`, `design.md` and `tasks.md`; do not create custom substitutes. Start `requirements.md` with `Roadmap: <IDs>` and the active mode. End `tasks.md` with "Update affected documentation" and "Validate sprint and update roadmap" (see `sprint-and-spec-guide.md` section 1).
2. Requirements: present, get approval. Design: prepare, get approval. Tasks: prepare, get approval. Only then implement.
3. Reference only the steering files and skills relevant to the sprint.
4. Clarify doubts instead of assuming. Use the 13-point outline in `sprint-and-spec-guide.md`.

## C. Implementation modes

- **Initial Mode (functional completeness):** implement all essential approved functionality; consistent medium-quality design; medium animation; avoid effort on decoration and advanced animation; integrate with the existing application; preserve working features.
- **Final Mode (refinement):** begins only after Initial Mode is complete and the whole app is verified; separate refinement sprints and specs; better visuals, richer interactions and transitions, more animation, polished responsiveness; preserve functionality; do not rewrite Initial Mode history.

## D. Design approval before implementation (new or substantially changed UI)

1. Understand the feature and check the existing app and locked design.
2. Refer to `design-system*.md`, `product.md` and `bix.md`.
3. Present economical alternatives if the design is not locked; use static frontends with mock data where useful.
4. Get approval, then implement. Do not repeat alternatives for locked designs.
5. **Locked screens are implemented from `design/previews/`** (decision 0007): the real UI must match the preview. Copy and rebuild it as React components and CSS Modules in `src/`; never import, link or load files from `design/`. Name the preview files a UI sprint implements in its `design.md`, and check the result against them at 390px and 1280px during validation.

## E. Development and delivery

1. Implement incrementally; reuse existing code; change only what the task needs.
2. Validate affected functionality; test integration with existing features; use the `mallwisp-validation` skill when appropriate (always at sprint end).
3. Present completed work and known limitations; get the owner's review; correct issues.
4. Update `docs/roadmap.md` and affected docs only for verified work; the `update-task-checkbox` hook ticks spec tasks.
5. Mark tasks complete only after verification.
6. Select the next eligible sprint. Every sprint contributes to one integrated application.
7. Model and session strategy: one coherent session per sprint; use multi-agent workflows only for the AI integration, multi-floor navigation and 3D map work (see `development-workflow.md`).

## F. Minor fixes

Understand, make a targeted change, run a relevant test, report. If it reveals larger architectural or product implications, stop and clarify.

## Approval requirements

Owner approval is required for: the sprint scope; requirements; design; tasks; any new or changed UI design that is not locked; roadmap order changes; major rewrites, migrations or new infrastructure; any deployment.

## Error and ambiguity handling

Missing dependency: report it as a blocker and propose reordering. Spec conflicts with locked decisions: stop and ask. Failing validation: do not mark complete; report and fix through the normal workflow. Unclear requirements: hand off to `product-discovery-and-decision`.

## Rules

No implementation before all three spec stages are approved. No claiming success without running checks. Never deploy without owner approval.
