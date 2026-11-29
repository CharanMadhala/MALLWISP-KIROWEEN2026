# 0007 - The design/ folder is the visual target (copy, never link)

- **Date:** 30 November 2026
- **Status:** Accepted (owner)

## Decision

1. The approved previews in `design/previews/` (with `design/wireframes/` and decisions 0003-0006) are the **visual target** for the real website. The real app must look and behave the same: layout, spacing, colours, typography, components, states and responsive behaviour.
2. For anything the previews show, they take priority over the raw references in `raw_references/website_design/`. For anything they do not show, the existing reference order in `design-system.md` section 1 applies.
3. **Copy, never link.** The frontend rebuilds the previews as React components and CSS Modules inside `src/` (tokens ported from `design/previews/assets/mallwisp.css` into `src/ui/`). Nothing in `src/`, `index.html`, the Vite config or tests imports, links to or loads files from `design/`.
4. Intentional differences between previews and app: self-hosted fonts instead of Google Fonts; Lucide from npm instead of the CDN; real data from `data/` instead of mock data; the preview toolbar and labelled wireframe placeholders (Bix, 3D map) are not rebuilt.
5. `design/` stays where it is. It changes only through an approved design change, and that change also updates the matching preview so the previews always show the approved design.

## Why

The previews were reviewed screen by screen with the owner. Copying (instead of linking) keeps the app build independent of the static preview files, lets the app use its own stack (React, CSS Modules, self-hosted assets), and keeps `design/` intact as hackathon evidence.

## Updated

`.kiro/steering/design-system.md` section 1 and references; `.kiro/steering/engineering-practices.md` section 1; `.kiro/steering/web-architect.md` Phase 6; `.kiro/skills/task-implementation/SKILL.md` section D; `.kiro/skills/design-reference-to-ui/SKILL.md`.
