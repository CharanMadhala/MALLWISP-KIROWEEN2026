---
name: design-reference-to-ui
description: Study a supplied visual reference or design a new MallWisp screen or component, then reproduce and adapt it faithfully to the Plinth-based design system. Use when the user shares an image or screenshot as a design reference, asks for a new UI element, or asks to lock or revise a design.
---

# Design Reference to UI

## Purpose

Learn from supplied visual references and design new MallWisp UI elements that align with the existing application. The lowest-credit approach is to lock the overall visual direction once, then approve individual screens or related screen groups with lightweight visual prototypes before implementation.

## When to activate

- The owner provides an image or screenshot as a design reference.
- The owner asks to design a new screen or component.
- A new feature needs a visual design.
- The owner asks to lock or revise a design.

Do not activate for website-structure work (whole-site planning, screen inventory, adding or reorganising screens or flows), which the auto `web-architect.md` steering handles, or for pure implementation of a locked design (`task-implementation`). When a single-screen change affects the site structure, check it against `web-architect.md` change mode.

## Inputs and outputs

- **Input:** the supplied reference(s), the request, and the current design documents.
- **Output:** an analysis of the reference; where needed, 2-3 lightweight alternatives (wireframe or styled static preview with mock data); after approval, a recorded design decision and an implementation hand-off. No implementation without the development workflow.

## Steering to follow

`.kiro/steering/design-system.md`, `design-system-components.md`, `design-system-screens.md`, `product.md`, `bix.md` (when the mascot appears), `documentation-governance.md`, `development-workflow.md`, `sprint-and-spec-guide.md`. Approved visual target: `design/previews/` and `design/wireframes/` (decision 0007). Primary raw visual source: `raw_references/website_design/`. Hands off to `task-implementation`.

## Workflow

1. **Inspect the actual reference.** Open it; do not judge it by filename.
2. **Decide its scope:** one component, a group, or an entire screen. A reference for one component does not automatically apply to the whole screen.
3. **Study:** layout, proportions, spacing, typography, colours, shapes, component styling, states, interactions, motion and overall aesthetic.
4. **Read the relevant design and product rules.** Consult `bix.md` when the mascot is involved.
5. **Compare** the reference and any proposal with the existing application and locked designs. Identify conflicts or missing design decisions.
6. **Clarify** when needed. If the reference conflicts with an approved decision, ask before proceeding.
7. **Alternatives** (only when the design is not locked): use three fidelity levels, choosing the cheapest that answers the question: wireframe only when layout is uncertain; otherwise a styled static preview with mock data, no backend, no complex interactions. One preview page can show all alternatives side by side.
8. **Approval:** get explicit owner approval on the chosen option.
9. **Implement** the approved design through the development workflow (spec, then functional implementation as the third level).
10. **Document:** update the design documentation per `documentation-governance.md` without losing earlier decisions; check consistency with the rest of the app.
11. **Keep the previews true:** when an approved change affects a screen or component that has a preview in `design/previews/`, update that preview too (remove rejected options afterwards), so the previews always show the approved design the real website copies. Never move, rename or delete `design/`.

## Reference fidelity rules

- Reproduce the reference's intended design principles faithfully; adapt it to MallWisp's tokens, responsiveness and functionality.
- Do not merely take inspiration and invent an unrelated design.
- Never invent brand colours, typography or styles; use the tokens.
- Third-party images (anime sites, stock Halloween art, store photos) are mood and structure references only; do not ship them.
- When asked to lock a design, update the correct documentation, keep earlier decisions, and check consistency.
- Do not implement a design merely because an image was supplied.

## Error and ambiguity handling

Unclear scope: ask whether the image is a component or a screen. Several conflicting references: list the conflicts and ask for a priority. Missing states (loading, empty, error): propose them using the state matrix in `design-system-components.md`.

## Credit-saving rules

Never regenerate an entire screen when one component changes. Reuse approved components and tokens. Do not create alternatives for locked designs. Use mock data. Avoid backend work during design comparison. Prefer screenshots and targeted feedback over long discussions.
