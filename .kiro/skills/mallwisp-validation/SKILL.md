---
name: mallwisp-validation
description: Verify MallWisp features, sprint deliverables and the whole application: unit and integration tests, critical journeys, regressions, responsive checks, data integrity, AI output validation, multi-floor route, map and checkpoint integrity. Use after a sprint or major feature, at milestones, when a whole-app check is requested, or after a significant fix.
---

# MallWisp Validation

## Purpose

Verify that individual features, sprint deliverables and the complete application work correctly, and report honestly. It does not change application code on its own; fixes follow the normal implementation workflow.

## When to activate

- A sprint implementation is complete.
- A major feature is delivered.
- A milestone is reached.
- The owner requests application-wide verification.
- A significant correction needs verification.

## Inputs and outputs

- **Input:** the sprint spec or change description, acceptance criteria in `product.md`, test tooling in the repository.
- **Output:** a validation report: what was tested, what passed, what failed, what was not tested, known limitations and recommended corrections.

## Steering to follow

`.kiro/steering/product.md` (acceptance criteria), `engineering-standards.md`, `engineering-practices.md`, `ai-and-data-integrity.md`, `dataset-engineering.md`, `mall-data.md`, `development-workflow.md`, `documentation-governance.md`. Called by `task-implementation`.

## Scope by situation

- During a task: targeted tests for the change only.
- After related changes: integration tests across touched modules.
- At sprint end: the sprint's acceptance criteria and regression on neighbouring features.
- At milestones: broader regression across completed features.
- Before declaring Initial Mode complete: comprehensive whole-application verification including the demo scenario end to end.
Testing is proportionate; do not run full suites for every tiny change.

## Coverage checklist

1. **Unit:** graph, Dijkstra with floor penalties, stop ordering, checkpoints, rerouting, facility-stop insertion, landmark resolution, catalogue matching and ranking, validators.
2. **Integration:** extraction through discovery; selection through routing; position correction through rerouting; pause and resume restore.
3. **Critical end-to-end journeys:** the demo scenario from welcome to completion on a mobile viewport; one desktop run; error paths (AI unavailable, ambiguous location, disconnected route).
4. **Regression:** previously verified features still work.
5. **Responsive UI:** mobile, tablet, desktop; 44px touch targets; contrast (including the focus ring at 3:1 or more); reduced motion; keyboard paths; screen routes, back button, refresh restore and Start over.
5a. **Performance and browsers (milestones):** check the budgets in `engineering-practices.md` section 7 (initial JS, map chunk, LCP, map frame rate, route calculation time) and the support matrix in section 8, including the automatic SVG map fallback when WebGL2 is unavailable.
6. **Data integrity:** `npm run validate:data`; IDs shared by the map and the graph; prices labelled; no broken references.
7. **AI output validation:** schema checks, unknown-ID rejection, timeout and malformed-response handling, scripted fallback.
8. **Mall floor and store representation:** all five floors render from data; stores and facilities present; sign names legible; frame rate acceptable on a mid-range phone.
9. **Multi-floor navigation:** valid connectors, preference respected, floor transitions confirmed, vertical movement drawn correctly.
10. **Route and checkpoint integrity:** instructions only at decision points; instruction completion separate from arrival; the next instruction appears only after arrival is confirmed; rerouting uses the newly confirmed position.
11. **Error handling and fallbacks** per `product.md` section 11.
12. **Labels and claims:** demo price, prototype data and schematic map labels present; no live-inventory or automatic-tracking claims; no QR anywhere.

## Reporting rules

Never claim a test passed if it was not executed. State test commands run and outputs summarised. Separate failures from not-tested items. Link failures to the acceptance criterion they violate. Recommend corrections but do not modify application code without following the applicable approval and implementation workflow.

## Error and ambiguity handling

Tooling missing: say so and list what could not be checked. Flaky results: re-run once and report both outcomes. Unclear acceptance criteria: hand off to `product-discovery-and-decision`.

## Rules

Do not duplicate `task-implementation`; this skill verifies, it does not select or implement. Keep reports short and specific.
