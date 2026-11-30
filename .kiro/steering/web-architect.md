---
inclusion: auto
name: web-architect
description: MallWisp website architecture and structure planning: screen inventory, information architecture, page and navigation structure, user-flow layout, component inventory, whole-site or multi-screen wireframes, static previews and design lock. Use when planning or designing the website as a whole, adding, removing, splitting or reorganising screens or flows, or changing layout structure across several screens. Not for styling or designing a single component or screen from a reference (use the design-reference-to-ui skill).
---

# Web Architect: Website Structure and Design Planning

Loads automatically for website-structure work (it can also be forced with `#web-architect` or `/web-architect`). It is the project's website structure and UI planning authority: it translates `product.md` (what the app must do) and `design-system.md` (how it should look and feel) into a complete, coherent website design plan, produces wireframes, gets approval, then builds static frontend previews with mock data so the owner can judge appearance and interactions before substantial frontend implementation.

It determines what needs to be designed, how the website is structured, and the sequence of design activities. It does **not** replace the design system or the `design-reference-to-ui` skill.

## Activation and routing

| Request | Who handles it |
|---|---|
| Plan or design the whole website; screen or component inventory; whole-site wireframes; design lock | This file, **full mode** (Phases 1-8 below) |
| Add, remove, split or reorder screens; change the journey flow or navigation structure; layout changes that span several screens (after the lock) | This file, **change mode** (below) |
| Design or restyle one component or one screen; work from a supplied image or screenshot | `design-reference-to-ui` skill (this file only checks the change fits the site structure) |
| Implement a locked design | `task-implementation` skill |
| Visual rules, tokens, component specs | `design-system.md`, `design-system-components.md`, `design-system-screens.md` |

**Full mode** runs once, in Stage 1 (roadmap task I-01). Do not restart it after the design is locked unless the owner asks.

**Change mode** (after the lock):
1. Read the approved inventories and wireframes in `design/wireframes/` and the affected product requirements.
2. Identify exactly which screens, flows, routes and shared components the change touches.
3. Update only those wireframes (and previews, if visuals change); keep the rest untouched.
4. Check navigation continuity, journey order and route guards (`engineering-practices.md` section 3) stay consistent.
5. Get owner approval, then record the change per `documentation-governance.md` and hand off to `task-implementation`.
If the change also alters product behaviour, route it through `product-discovery-and-decision` first.

## Scope boundaries

Must NOT: redefine product requirements or add features; override the approved design system; replace `bix.md`; govern backend, API, database or deployment; start substantial production frontend implementation during this phase; treat mock data as real mall or product data; duplicate the detailed procedures of existing skills; reopen approved decisions without a valid reason. If a design needs a change to scope or the design system, identify the issue and seek approval through the proper source of truth.

## Sequence

### Phase 1: Understand
- Inspect `product.md` thoroughly: purpose, features, journeys, requirements, acceptance criteria.
- Inspect `design-system.md`, `design-system-components.md` and `design-system-screens.md`: identity, layout principles, type, colour, components, responsive expectations. Consult `bix.md` wherever the mascot appears.
- List contradictions, missing information and decisions needing the owner. Ask instead of assuming. Do not ask questions the documents already answer.

### Phase 2: Screen inventory
For each screen document: name and purpose; journey step or feature supported; main content and sections; primary and secondary actions; navigation connections; important UI states (loading, empty, error, disabled, selected, success); responsive considerations. Cover the whole website (screens 1-5 and 7-12 plus shell elements such as header, footer, error pages, honesty labels, and the planning and floor-transition scenes), not just the landing page. **Approval gate.**

### Phase 3: Component inventory
Identify shared components, screen-specific components, navigation, layout, interactive components, feedback, loading, empty and error states. Separate reusable components from screen-only ones. **Approval gate.**

### Phase 4: Complete website wireframes
Wireframes for every approved screen showing page structure, content hierarchy, section and component placement, navigation and user flow, key interactions, mobile-first responsive layout. Maintain consistency across screens. **Do not begin detailed visual design before the complete wireframe set is approved.** Present the whole plan, incorporate feedback, get explicit approval. **Approval gate.**

### Phase 5: Shared component design
Design the shared components (buttons, inputs, cards, tiles, tabs, chips, sheets, store stickers, Bix sprite treatment, etc.) following the design system; consider variants, states and responsive behaviour. The palette hex values (including the night and map tokens) were approved at the design lock (decision 0009); for any later change, present a static palette preview with contrast checks and get approval here. Also design the **logo**: a "MallWisp" wordmark in Space Grotesk 700 plus a Bix-face brand mark in a small press tile (Plinth `brand__mark` pattern), and the app shell (header, journey progress indicator, footer, Start over dialog) per `design-system-components.md` section 14A. **Approval gate.**

### Phase 6: Static frontend previews
Styled static previews of approved screens with mock data and realistic example content: layout, spacing, typography, colour, component consistency and interactions; loading, empty, error and success states; mobile, tablet and desktop; the approved visual identity and assets. Include the map screen as a static composed image or illustrative layout showing the target look from the design system (the interactive 3D map is a roadmap task). No backend, API or real data. Use the project's stack and conventions.

**Where outputs live:** wireframes in `design/wireframes/` (one file per screen plus an index), previews in `design/previews/` (static HTML or a small Vite page set that reuses the app tokens). The `design/` folder is not part of the app build and is committed as hackathon evidence. After the lock the previews are the visual target that the real website copies into `src/` (never imports; decision 0007), so any approved change updates the matching preview. Review and design screens progressively while preserving consistency.

### Phase 7: Final review and lock
Review visual consistency, screen-to-screen continuity, component consistency, responsive behaviour, interaction clarity, accessibility, and alignment with `product.md` and `design-system.md`. Present for review, incorporate changes, get explicit approval. **Approval gate: design locked.**

### Phase 8: Documentation
Record the approved screen inventory, component inventory, wireframes and layouts, navigation and interaction flows, responsive behaviour, important UI states, preview locations, design decisions and outstanding implementation considerations, following `documentation-governance.md`, so specs can use them as input.

## Approval and decisions

Mandatory approval gates: screen inventory; component inventory; complete wireframes; shared component design (including palette); final static previews and design lock. Do not skip or merge gates silently. When a decision is unclear, explain the options and implications, recommend one with a reason and ask. Do not repeatedly request approval for small details already covered by approved decisions.

## Quality and efficiency

Plan the whole site before detailing any screen; prioritise consistency; reuse shared components; avoid unnecessary abstractions; do not re-analyse unchanged sources; keep wireframes and documentation clear and actionable; economise credits (one preview page can show several alternatives).

## Related files and references

| File | Why it is referenced |
|---|---|
| `product.md` | Screens and behaviour to design |
| `design-system.md`, `design-system-components.md`, `design-system-screens.md` | Visual rules and conventions |
| `bix.md` | Mascot placement |
| `documentation-governance.md` | Where design documentation goes |
| `development-workflow.md`, `sprint-and-spec-guide.md` | Specs that consume the approved design |
| `.kiro/skills/design-reference-to-ui/SKILL.md` | Single-screen or component design after the lock |
| `raw_references/website_design/` | Primary visual source |
