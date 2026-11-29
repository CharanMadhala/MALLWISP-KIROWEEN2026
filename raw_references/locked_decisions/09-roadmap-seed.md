# 09 - Roadmap Seed, Stages and Model Strategy (Locked)

Sources: owner's sketches in `raw_references/planned_project_workflow/` (general, stage 1 to 4), `split_decision.txt`, `remaining_skills.txt`. Feeds `development-workflow.md`, `project-planning.md` and `docs/roadmap.md`.

## 1. Stages

| Stage | What happens | Output |
|---|---|---|
| 1. Initial phase (plan only) | Lock product understanding, create steering, skills, hooks; steering locks website wireframes and common UI components (static previews with mock data) | `product.md`, steering, skills, hooks, wireframes, component previews |
| 2. Master task list | Whole application broken into tasks, high to low priority (main features to add-ons), with an Initial section and a Final section | `docs/roadmap.md` |
| 3. Spec-driven sprints | Pick one or several tasks, run requirements, design, tasks, implement, produce working output, then pick the next | Working app increments |
| 4. Deployment | Netlify power, with `deployment.md` rules applied to the code from the start | Preview and production deploys (owner approval) |

Hand-off: the owner completes Stage 1, Stage 2 and the first sprints of Stage 3, then hands over to the second team member, who continues from the roadmap and workflow files.

## 2. Modes

- **Initial Mode:** all essential features, medium animation, consistent medium-quality design.
- **Final Mode:** begins after Initial Mode is complete and verified; high-quality animation and visual polish in separate refinement sprints; preserves all functionality. Includes optional work: original costume characters, storefront stickers and loading backdrop in the Archist style, optional 3D Bix spike.

## 3. Model strategy (from the sketch)

- Primary model: Claude Sonnet 5.5 (about 1.3x credits).
- Effort: high for initial analysis and important reviews; medium for routine sprint work.
- Claude Opus 5.5 (about 2x credits): use selectively for independent reviews of product or architecture and for genuinely difficult engineering problems.
- Session strategy: one coherent session per independent spec or sprint. Keep requirements, design and tasks approvals and initial implementation together.
- Memories: on throughout development.
- Multi-agent workflows: off by default. Turn on for complex AI integration, the complex multi-floor navigation system, and the 3D mall representation (while building them).

## 4. Seed priorities (to be finalised in `docs/roadmap.md`)

Order follows dependencies. The two hardest engineering challenges come first.

1. Project scaffold, tokens, shared UI components (from approved previews), CI scripts, Netlify-ready config (no deploy).
2. Mall dataset foundation (approved blueprint, schema, validator, the five-floor graph).
3. **Multi-floor routing engine** (graph, shortest paths, stop ordering, checkpoints, rerouting, tests).
4. **3D mall map proof of concept** (procedural floors from data, three-quarter camera, floor fading, route line, Bix marker, performance check on a mid-range phone; SVG isometric fallback decision).
5. Shopping assistant (extraction, clarification, editable list, demo list) with the provider adapter and scripted fallback.
6. Product discovery and comparison (matching, ordering, destination selection).
7. Landmark resolution and confirmation.
8. Route summary and planning animation.
9. Navigation experience and in-journey controls (checkpoints, floor transitions, facility stops, skip, change, pause, resume).
10. Store arrival checklist and completion summary.
11. End-to-end testing, responsive pass, demo reliability.
12. Deployment readiness (owner approval required).
13. Final Mode refinement sprints and optional items.
14. Hackathon submission assets (video, write-up, Kiro evidence).

The owner approves any change to this order.

## 5. Hand-off package

At hand-off, these must exist and be accurate: `product.md`, `design-system.md`, `engineering-standards.md`, `development-workflow.md`, `project-planning.md`, `docs/roadmap.md` (with statuses), `docs/decisions/` (decision log), and the approved wireframes and component previews. The roadmap must carry a "How to continue" section.

## 6. Hackathon evidence to preserve

Steering files, specs (requirements, design, tasks), hooks, important decisions, test results, lessons learned.
