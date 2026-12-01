Roadmap: I-05
Mode: Initial

> **Status: APPROVED** by the owner with the batch of 2026-12-03 (plan questions 3, 7, 8, 11, 12 and 13). Finalised for implementation after S1 (layout files, `graph.json`, `landmarks.json`) and S2 (`src/domain/routing`) were built. Decisions: packages `three` and `@react-three/fiber` only (no drei); SVG renderer not built (interface, WebGL2 check and decision record only); throttled headless Chromium is the performance proxy; no separate static preview, screenshots at validation. The mall roster is still awaiting owner approval, so every result is "verified on proposed data".

# Requirements Document: S3 3D Mall Map Proof of Concept

## Introduction

Roadmap I-05 (sprint S3, spec folder `s3-map-poc`). Renders the whole fictional mall (five floors, LGF to TF) in 3D from the authored layout files, with a three-quarter camera, active-floor detail, faded other floors, route line, Bix marker, facility markers and a side multi-floor view. Visual language: `design-system-screens.md` section 4 and the references in `raw_references/mall_layout/3D_mall_references/` (private, read from the `rawfile` branch or the owner's local folder; never committed). Product behaviour: `product.md` section 9 (map). Multi-agent workflow is allowed for this sprint.

### Objective

Prove the 3D map works with real layout data, hits the performance budget, and can be swapped for an SVG renderer without touching the rest of the app.

### Dependencies and blockers

- **I-03 layout files** exist (`data/mall/hollow-moon/layout/{LGF,UGF,FF,SF,TF}.json`, schema `data/schemas/layout.schema.json`, Zod in `data/schemas/index.ts`) plus generated `graph.json` and `landmarks.json`. They are PROPOSED data (roster awaiting owner approval). The map renders only from these files and store names from `stores.json`. A small valid layout fixture in `data/fixtures/valid/` proves that a second layout renders without code changes.
- **I-04 route output**: the route line renders from the S2 `Route` type (`src/domain/routing`), computed on `graph.json`. Tests may also use `data/fixtures/valid/routing-mini.graph.json`.
- S3 needs new runtime dependencies `three` and `@react-three/fiber` (locked stack in `engineering-standards.md` section 1). Approved (plan question 7): exactly `three` and `@react-three/fiber`; versions and licences are recorded from the installed packages. No `@react-three/drei`.
- S0b tokens and shared UI exist. Map tokens (`map-*`, listed in `design-system-screens.md` section 4 and `design/previews/palette.html`) are added by this sprint to `src/ui/tokens.css`, as S0b left them out on purpose.
- Real mid-range phone measurements cannot be made in the sandbox (plan question 11).

### Out of scope

Navigation screen layout and controls (I-11), floor-transition animation (F-01), costume or store sticker art (F-02, F-03), 3D Bix model (F-05), tap-to-pick start on the map (I-09 uses the interface this sprint provides, but the picking UI is built there), a full SVG renderer (only the interface and the switch decision, see Requirement 8).

## Requirements

### Requirement 1: Renderer interface and lazy loading

1. THE map SHALL be accessed through a `MapRenderer` interface in `src/features/navigation/map/` (props: layout data, active floor, route, markers, camera mode, callbacks), so a second renderer can replace the 3D one.
2. THE 3D renderer, Three.js and scene code SHALL be one lazy-loaded chunk, at most 600 KB gzipped, and SHALL NOT be part of the initial JavaScript (200 KB budget, `engineering-practices.md` section 7).

### Requirement 2: Geometry from layout files

1. THE scene SHALL be built only from the layout files: store footprints as extruded partitions (3 m, shell 4 m, floor-to-floor 5 m), corridor floors, atrium voids, connector positions, facility points and pillar positions, in the metre coordinate system of `mall-data.md` section 6A (x east, y south, shared origin).
2. THE scene SHALL contain no hard-coded mall data. A second layout fixture SHALL render without code changes.
3. THE geometry builder SHALL be a pure function from layout data to plain geometry descriptions, unit-tested without WebGL.

### Requirement 3: Camera and floors

1. THE camera SHALL be a three-quarter perspective at 35 to 45 degrees above the floor, with pan, zoom and rotate limits, and a reset control.
2. THE active floor SHALL show full detail. Other floors SHALL be faded or hidden by a mode (`stacked`, `active-only`). The side multi-floor view SHALL show the active floor and floors that contain selected stores at reduced opacity, and tapping a floor SHALL switch the active floor.
3. THE map SHALL expose the active floor as a controlled prop and a change callback.

### Requirement 4: Route, markers and labels

1. THE map SHALL draw the route line for the active floor from the engine route, with the arrow at the end, and mark floor-change points on connectors.
2. THE map SHALL show a Bix marker at the last confirmed position (a placeholder shape or the I-14 sprite when available), destination markers, and facility markers (lift, escalator, stairs, toilets, seating, food, entrances).
3. WHERE a destination exists, THE map SHALL highlight the destination store and mute other stores, as in `sample_mall_3D_reference_navigation.jpeg`.
4. THE map SHALL label stores, with labels that stay readable at the default zoom, and SHALL show the text "Schematic map, not an official floor plan" in the map frame.
5. THE map SHALL NOT claim live position or continuous tracking.

### Requirement 5: Visual language

1. THE map SHALL follow `design-system-screens.md` section 4 (white walls with visible height, terracotta corridor floor, cream shop floors, atrium garden, dark midnight surround) using only `map-*` tokens that this sprint adds to `tokens.css`, each with a contrast or legibility note. No new colour outside the approved palette without an owner decision.

### Requirement 6: Performance

1. THE sprint SHALL measure and report: map chunk size (gzip), time to first frame, frames per second while panning, and draw calls, in headless Chromium with CPU throttling as a stated proxy for a mid-range phone.
2. THE budget SHALL be 30 fps or more while panning on a mid-range phone. IF the proxy measurement is below 30 fps, THEN the report SHALL say so and list the simplification applied (non-active floors simplified, instanced repeated props, device pixel ratio capped at 2, rendering paused when the tab is hidden).
3. THE report SHALL list the real-phone check as a pending owner step. It SHALL NOT claim a real-phone result.

### Requirement 7: Accessibility and degraded modes

1. THE map SHALL be decorative-plus-supplementary: all information on it SHALL also exist in the steps list (I-11). The map region SHALL have an accessible name and a short text description, and floor tabs SHALL use the S0b Tabs component.
2. THE map SHALL respect reduced motion (no camera easing animation, instant floor switch).
3. WHEN WebGL2 is unavailable, THE map SHALL report `unavailable` through the interface so the app can show the fallback view.

### Requirement 8: SVG fallback decision

1. THE sprint SHALL implement the capability check (WebGL2 and a short frame-time probe), the automatic switch signal, and a **decision record** (next free `docs/decisions/` number) that states whether the budget was met and whether the SVG renderer is needed in Initial Mode. A minimal isometric SVG renderer is built only if the owner approves it (plan question 8).

### Requirement 9: Tests

1. Unit tests: geometry builder (counts, heights, coordinates, void handling), floor visibility modes, label placement helpers, capability check logic with a stubbed context.
2. End to end (Playwright, `mobile` and `desktop`): the map page of the Gallery or a dev route loads, shows five floor tabs, switches floor, shows the route line element count for a fixture route, and shows the fallback notice when WebGL is blocked (launch flag). No console errors and no CSP violations with the `netlify.toml` policy.
3. Screenshots SHALL be captured for the owner review, not committed as baselines.

### Requirement 10: Boundaries and documentation

1. THE sprint SHALL import nothing from `design/` or `raw_references/`, and SHALL leave `netlify.toml` unchanged unless the owner approves a CSP change (workers, blob and wasm are not expected).
2. THE sprint SHALL update `docs/setup/getting-started.md` (new dependencies, licences, commands), write `docs/architecture/map.md`, and tick I-05 only after verification on Node 24.

## Edge cases

A floor with no stores; a layout with an atrium void under a bridge; a route that changes floors twice; a start on a floor not in the route; very long store names; device context lost; reduced motion; viewport 390px and 1280px; layout with overlapping stores (rejected by the S1 validator, not rendered).

## Viewing the map

There is no product screen yet (navigation screen is I-11). The map is shown on a dev page `map.html` (entry `src/features/navigation/map/dev/main.tsx`), built only in the `gallery` Vite mode like `gallery.html`, so it is never part of the production build. This page is the only place the sprint adds UI.

## Open items for the owner

The mall roster is awaiting approval (I-05 status must say "verified on proposed data"). The real mid-range phone frame-rate check is an owner step.
