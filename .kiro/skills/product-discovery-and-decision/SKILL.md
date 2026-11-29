---
name: product-discovery-and-decision
description: Clarify and lock MallWisp requirements and project decisions. Use when the user explains a new feature, adds or changes a requirement, asks to clarify or lock a product, technical or design decision, asks a Kiro-related project question, or wants an existing feature or design revised.
---

# Product Discovery and Decision

## Purpose

Turn the owner's explanations into approved, documented decisions without losing earlier ones. It handles requirement discovery, feature explanations, project decisions and clarification of Kiro-related doubts. It never begins implementation.

## When to activate

- The owner explains a new feature or gives additional requirements.
- The owner asks to clarify or lock a product, technical or design decision.
- An existing feature, screen or design needs revision.
- The owner asks a Kiro-related project question (steering, skills, hooks, specs, powers, modes).

Do not activate for: implementing an approved sprint (`task-implementation`), working from a supplied image (`design-reference-to-ui`), verification (`mallwisp-validation`), deployment (`deployment-workflow`).

## Inputs and outputs

- **Input:** the owner's explanation, any attached references, and the current approved state in the steering files and `raw_references/locked_decisions/`.
- **Output:** (1) a presented understanding for approval; (2) after approval, updated source-of-truth documents; (3) a report listing every file changed and every affected spec or roadmap task.

## Steering to follow

`.kiro/steering/product.md`, `development-workflow.md`, `sprint-and-spec-guide.md`, `design-system.md`, `engineering-standards.md`, `ai-and-data-integrity.md`, `documentation-governance.md`. Reference them; do not copy their content. Hands off to `design-reference-to-ui` for visual references, `task-implementation` once work is approved, `deployment-workflow` for deploy requests.

## Decision types

Distinguish and handle each:
1. **Product feature discovery:** what users can do, screens, behaviour, acceptance. Source of truth: `product.md`.
2. **Technical or project decision:** stack, architecture, workflow. Sources: `engineering-standards.md`, `engineering-practices.md`, `deployment.md`, `development-workflow.md`; record significant ones in `docs/decisions/`.
3. **Design decision:** visual language, components, screens. Sources: `design-system*.md`, `bix.md`.
4. **Kiro-related doubt:** explain the concept, ask whether more detail is needed, then lock only after the owner confirms.

## Workflow

1. Understand what the owner is explaining. Restate it briefly and classify it.
2. Identify missing information and ambiguity. Check what the existing files already answer and do not ask for it again.
3. Ask focused questions, preferably one topic at a time.
4. Consider the complete application and existing decisions; look for conflicts with `raw_references/project_idea.md`, the locked decisions and approved specs.
5. Identify affected screens, features, specs, roadmap tasks, steering files and skills.
6. Present the complete understanding and the exact files that would change.
7. Obtain explicit approval before locking.
8. Update the correct source-of-truth document (the steering files are the live authority), preserving existing information and marking items approved, proposed, deferred or undecided. For significant decisions add a numbered record in `docs/decisions/` (next number after the latest). Never edit `raw_references/` (including `locked_decisions/`) to reflect new decisions.
9. Check whether previously approved decisions need revision; list them.
10. Report all affected files and changes.

## Approval requirements

Nothing is locked, written to a steering file or added to the roadmap without owner approval. Proposals stay separate from approved items.

## Error and ambiguity handling

- Conflicting sources: name both, explain the difference, ask which governs. Never silently choose.
- Missing essential information: ask; do not assume.
- A requested change would break an approved decision: explain the impact and ask whether to supersede it; record it in `docs/decisions/` if approved.
- Out-of-scope requests (for example QR scanning, live inventory): point to `product.md` section 4 and ask whether to change the scope.

## Rules

- Do not begin implementation merely because a requirement became clear.
- Do not duplicate the work of other skills.
- Keep changes minimal and traceable; never delete earlier decisions without noting the supersession.
