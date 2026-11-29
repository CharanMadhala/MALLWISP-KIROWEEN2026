---
inclusion: auto
name: project-planning
description: Rules for the MallWisp master task list (docs/roadmap.md): creating tasks, prioritising, dependencies, Initial vs Final Mode sections, selecting sprints, status values and hand-off. Use when planning, reprioritising or selecting the next sprint.
---

# Project Planning

Answers "what to build, and in what order". `development-workflow.md` answers "how to complete selected work". This file merges the earlier `task-prioritisation.md` into one planning file. Flow: product and approved design, then this file creates and prioritises the master roadmap, then the workflow selects tasks, creates specs and implements sprints, producing verified features.

## 1. Responsibilities

- Create the complete master task list.
- Prioritise tasks from high to low.
- Identify dependencies and blockers.
- Organise tasks into workstreams and phases.
- Define Initial Mode versus Final Mode as project-wide phases (the workflow follows the active phase when implementing each sprint).
- Maintain the master roadmap at `docs/roadmap.md`.
- Select the next sprint from the prioritised roadmap (with the `task-implementation` skill).

## 2. The master task list

`docs/roadmap.md` is the authoritative list of approved development work, separate from steering files and individual specs. The whole application is broken into tasks from high priority to low priority (main features to add-ons), in two sections:
- **Initial tasks:** all essential features, medium animation, consistent medium-quality design.
- **Final tasks:** refinement, high-quality animation and optional or polish items.

Each task records: ID; name; description and expected outcome; priority; dependencies and blockers; current status; Initial or Final Mode status; sprint assignment; associated spec reference; verification status; deferred work and add-ons; decisions or notes. Build the list from approved product understanding and project materials. Do not invent requirements or arbitrary priorities. The development workflow changes depending on whether a task is in the Initial or the Final section.

## 3. Prioritisation rules

1. Build and test early the two major engineering challenges: the multi-floor routing engine and the 3D mall map proof of concept.
2. Then essential features in dependency order and integration.
3. Then add-ons and advanced polish; defer work that needs high effort and contributes little.
4. A task is eligible when its dependencies are verified.
5. Kiro may propose reordering for technical dependencies, blockers or a better sequence, explaining the reason; the owner approves before the approved order changes.
6. Prefer the order that keeps the application demonstrable after every sprint.

## 4. Sprints

A sprint is one or several related tasks that form a coherent, independently testable deliverable. Do not combine unrelated tasks for convenience. Consider dependencies, effort and integration needs. Each sprint is delivered through one native Kiro spec.

## 5. Status values

Proposed; Awaiting clarification; Awaiting approval; Approved; Ready; In progress; Blocked; In review; Verified; Complete; Deferred. Complete only after verification. Initial and Final Mode status are tracked separately.

## 6. Phases and hand-off

Initial Mode runs first. Final Mode starts only after Initial Mode is complete and the whole app is verified, as separate refinement sprints. At hand-off the roadmap must hold current statuses, open decisions, and a "How to continue" section so the next contributor can proceed without a briefing.

## 7. Maintenance

Update statuses only for verified work; keep the list scannable; record deferred items with reasons; keep it consistent with `product.md`. Task IDs (I-01, F-01 and so on) are stable labels and are never renumbered; the order of the list is the priority. Each spec names its roadmap IDs in a `Roadmap:` header, and the `update-task-checkbox` hook updates those entries when the spec's final "Validate sprint and update roadmap" task completes with passing validation.

## Related files and references

| File | Why it is referenced |
|---|---|
| `development-workflow.md`, `sprint-and-spec-guide.md` | Sprint and spec lifecycle |
| `product.md` | Source of approved scope |
| `dataset-engineering.md`, `mall-data.md` | Dataset tasks and dependencies |
| `engineering-standards.md` | Technical dependencies |
| `documentation-governance.md` | Roadmap maintenance |
| `docs/roadmap.md` | The master task list |
| `.kiro/skills/task-implementation/SKILL.md` | Sprint selection and execution |
| `raw_references/locked_decisions/09-roadmap-seed.md` | Seed priorities |
