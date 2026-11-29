# 0002 - web-architect.md becomes auto inclusion

- **Date:** 29 November 2026
- **Status:** Accepted (owner request)
- **Context:** `web-architect.md` was manual, so it only loaded when typed as `#web-architect`. The owner wants it to load automatically whenever website architecture needs planning or design. The `design-reference-to-ui` skill already handles designing a single component or screen, so a broad trigger ("designing any web element") would overlap with it and could restart the whole-site workflow for small changes.

## Decision

- `web-architect.md` switches to `inclusion: auto`, with a description scoped to **website structure**: whole-site planning, screen and component inventories, information architecture, navigation structure, multi-screen wireframes, and adding, removing or reorganising screens or flows.
- Two modes: **full mode** (the 8-phase workflow, run once in Stage 1, task I-01) and **change mode** (after the lock: update only the affected screens, flows and wireframes).
- Single-component or single-screen design, and work from a supplied image, stay with the `design-reference-to-ui` skill. The skill checks structural impact against `web-architect.md` change mode.

## Consequences

Steering count is now 3 always and 13 auto (no manual files). Updated: `web-architect.md`, `design-reference-to-ui/SKILL.md`, `development-workflow.md`, `docs/kiro-setup-overview.txt`.
