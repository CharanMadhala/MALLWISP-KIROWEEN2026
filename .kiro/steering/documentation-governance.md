---
inclusion: auto
name: documentation-governance
description: Where MallWisp documentation lives, who owns which document, and when to update it. Use when creating, updating, moving or reviewing project documentation, decision records, roadmap status, API or data docs, setup instructions, READMEs or lessons learned.
---

# Documentation Governance

Keeps documentation accurate, consistent and aligned with implementation without overdocumenting. Documentation follows implementation: never claim functionality exists when it has not been implemented and verified. Update only what a change affects.

## 1. Principles

- Documentation reflects actual implementation; keep it accurate, concise and easy to understand.
- Avoid duplication; link related documents instead of copying them.
- Clear headings, consistent terminology, structured sections.
- Document important decisions and the reasoning.
- Do not document assumptions as confirmed facts.
- Distinguish implemented, planned, proposed and deferred functionality.
- Avoid lengthy reports for routine tasks; no documentation that adds no value.
- Every document has a clear purpose and audience.
- Be honest about progress: state incomplete, untested and partial work.

## 2. Documentation structure

```
MallWisp/
  .kiro/steering/      rules for Kiro (product, design, engineering, AI/data, deployment, workflow, planning, docs)
  .kiro/skills/        specialised workflows
  .kiro/hooks/         automations
  .kiro/specs/s<n>-<slug>/  requirements.md (with Roadmap: header), design.md, tasks.md (native Kiro specs)
  docs/
    roadmap.md           master task list
    kiro-setup-overview.txt  index of Kiro files
    architecture/        created when there is content
    features/            per-feature documentation after implementation
    api/                 endpoint contracts
    data/                schemas and relationships
    setup/               prerequisites, install, env vars, run, test, build, deploy
    testing/             test strategy notes and results
    decisions/           decision records
  design/
    wireframes/          approved wireframes (web-architect phase)
    previews/            static previews with mock data (not part of the app build)
  raw_references/        original inputs (never edited; third-party parts are git-ignored and shared privately)
    locked_decisions/    frozen snapshot of planning decisions that seeded the steering
  .gitignore             keeps secrets, build output and third-party references out of Git
  README.md              overview, getting started, licence and attributions (Plinth by Uiverse, fonts, icons)
```

Create folders only when there is useful content. Propose significant reorganisation and obtain approval first. Inspect current documentation before creating or restructuring anything.

## 3. Ownership (authority per category)

| Document | Authority |
|---|---|
| `product.md` | Product requirements |
| `design-system.md`, `design-system-components.md`, `design-system-screens.md` | Visual standards |
| `bix.md` | Bix character |
| `engineering-standards.md`, `engineering-practices.md` | Engineering practice |
| `ai-and-data-integrity.md` | AI and data trust |
| `dataset-engineering.md`, `mall-data.md` | Dataset rules and mall blueprint |
| `deployment.md` | Deployment rules |
| `development-workflow.md`, `sprint-and-spec-guide.md` | Workflow and spec format |
| `project-planning.md`, `docs/roadmap.md` | Planning rules and the master task list |
| `.kiro/specs/*` | Per-sprint requirements, design, tasks |
| `docs/decisions/` | Architecture and project decisions |
| `docs/api/`, `docs/data/` | API contracts and data schemas |
| `README.md`, `docs/setup/` | Overview and getting started |

Avoid maintaining conflicting versions of the same information.

**Precedence.** The steering files are the live source of truth, together with accepted records in `docs/decisions/`. `raw_references/project_idea.md` and `raw_references/locked_decisions/` are historical inputs: never update them to reflect new decisions; record the change in steering and in a new `docs/decisions/` entry instead. `raw_references/locked_decisions/` is a frozen snapshot of the 29 November 2026 planning session.

## 4. Update discipline

When implementation materially affects documented behaviour:
- identify the affected documents and update them alongside the change;
- keep API contracts synchronised with actual endpoints;
- update architecture documents when architectural decisions change;
- update setup instructions when dependencies or environment requirements change;
- update feature documentation when user-visible behaviour changes;
- update test documentation when important testing procedures change.

Do not update unrelated documents for small changes (a CSS fix does not touch architecture docs).

## 5. Product specification governance

`product.md` is the authority for approved requirements. Do not silently change requirements through implementation. Keep proposals separate from approved requirements. If implementation reveals a needed change, discuss it with the owner and update `product.md` only after approval. Keep implemented behaviour consistent with the approved specification.

## 6. Decision records (`docs/decisions/`)

Maintain records for significant technical decisions. Each record: title; date; context and problem; options considered; selected decision; reasoning and trade-offs; consequences; status (proposed, accepted, superseded, rejected). Reserve them for decisions that materially affect architecture, technology, security, data models or future development. Not every minor choice needs one. Record overrides of the master plan here (the initial overrides are listed in `raw_references/locked_decisions/00-locked-decisions-index.md`).

## 7. API and data documentation

Document important endpoints with request and response structures, validation rules and error responses. Keep data models and schemas synchronised with the implementation. Document key relationships between entities. Record assumptions and limitations. Never document demonstration data as live or real data.

## 8. Setup and environment documentation

Maintain: prerequisites; dependency installation; local development; environment variable configuration; running the app and the local AI model; starting the dev server and functions; running tests; building; deployment steps (as approved). Never include secrets or credentials.

## 9. Progress and implementation tracking

Distinguish planned, in progress, implemented, tested and completed work. Do not mark a feature complete merely because UI exists. Record incomplete integrations and known limitations. Keep blockers visible. Update `docs/roadmap.md` when meaningful milestones are reached; avoid rewriting progress after insignificant changes. Do not create a hook that blindly rewrites progress or lessons learned after every message. Add to a lessons-learned note only for genuinely reusable discoveries (technical findings, repeated mistakes, workflow or credit-saving improvements).

## 10. Quality and consistency

Consistent terminology across documents; descriptive hyphenated filenames; avoid unexplained abbreviations; practical examples where they help; diagrams consistent with the system; remove obsolete information when replaced; mark superseded documents; avoid multiple competing master documents.

## 11. References and sources

Preserve original references; never modify raw reference materials without approval; distinguish external references from approved decisions; keep attribution for external assets, libraries and technical references; do not treat an inspiration image as an approved design until the owner confirms it.

## 12. Change history and hand-off

Significant changes are traceable through Git. Update documents when approved decisions change. A new contributor must be able to continue from `docs/roadmap.md`, the steering files and `docs/decisions/` without a verbal briefing, so keep the roadmap's "How to continue" section current.

## 13. Handling conflicts and multi-file changes

When a new decision affects several files: identify the source-of-truth document; identify every affected document and skill; explain the changes; obtain approval where required; update all references consistently; verify no outdated contradictory instruction remains. If two documents conflict, name the conflict and ask; do not silently pick one.

## Related files and references

| File | Why it is referenced |
|---|---|
| `development-workflow.md`, `sprint-and-spec-guide.md` | Workflow and progress updates |
| `project-planning.md`, `docs/roadmap.md` | Roadmap maintenance |
| `product.md`, `design-system.md`, `bix.md` | Documents owned here |
| `engineering-standards.md`, `engineering-practices.md`, `ai-and-data-integrity.md` | Technical documentation rules |
| `deployment.md`, `dataset-engineering.md`, `mall-data.md` | Setup and data documentation |
| `.kiro/skills/*/SKILL.md` | Skills that update documents after approval |
| `docs/kiro-setup-overview.txt` | Index of all Kiro files |
