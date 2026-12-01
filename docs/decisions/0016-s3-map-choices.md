# 0016: S3 map choices

Date: 2026-12-01. Status: accepted (confirmed by the owner on 1 December 2026; this record states what was built). Real-phone check by the owner on 1 December 2026: the map works fine; the isometric SVG fallback is not built. Roadmap I-05, sprint S3.

## Context

Prove the 3D mall map with real layout data, within the performance budget, behind an interface that lets an SVG renderer replace it.

## Decisions

- **Packages:** `three` 0.187.0, `@react-three/fiber` 9.8.2 (dev: `@types/three` 0.187.0), all MIT. No `@react-three/drei`. React 19.3 peer dependencies installed without conflict.
- **Camera:** own small rig (about 150 lines) instead of `OrbitControls`: it gives exactly the limits wanted (35 to 45 degrees fixed at 40, yaw plus or minus 45, pan clamped to the floor) and keeps the chunk small. Measured map chunk: 243 KB gzip including Three.js, against the 600 KB budget.
- **Structure:** pure modules (geometry, visibility, route lines, labels, capability) tested without WebGL; Three code only in `three/`.
- **Routing link:** the route line is drawn from the S2 `Route` type and the generated `graph.json` node coordinates.
- **Labels and markers:** canvas-texture sprites cached per text; Lucide glyphs drawn from the icon node data of the installed `lucide-react` (`__iconData`, read through a guarded cast because the package types export only the default component). Route, labels and markers ignore the depth buffer so partitions never hide them.
- **Bix:** labelled placeholder disc, not a drawn figure. The I-14 sprite replaces it.
- **Store category colours:** `stores.json` has 12 category groups, the palette 8 colours. Mapping in `map-colours.ts` (accessories-jewellery to fashion; books-stationery to home; supermarket to food; cinema to entertainment).
- **Dev page:** `map.html` is built only in the `gallery` mode (`vite.config.ts` input list; the gallery build also writes a manifest for `scripts/check-sizes.mjs`).
- **CSP:** unchanged. The map needs no worker, blob or wasm source. `e2e/map.spec.ts` ran with the `netlify.toml` policy applied: no violation, console error or cross-origin request.

## SVG fallback decision

The automatic switch is implemented: WebGL2 context check, `webglcontextlost`, a render error, and a probe of the median frame time of the first warm frames (more than 50 ms switches). When it triggers, `MapView` shows a text notice ("The 3D map is unavailable on this device. Use the steps list.") and reports `unavailable`.

Measured result (headless Chromium 159, software GL, so pessimistic; see `docs/testing/s3-verification.md`): in `active-only` mode panning ran at 43 fps (1x), 34 fps (4x CPU throttle) and 29.5 fps (6x). In `stacked` mode it ran at 28.3, 23.1 and 20.8 fps; the first version of stacked mode ran at 23.2 fps at 1x, and flattening the faded floors (no slab, shop and corridor rectangles only) improved it. The warm-frame probe median was 35 ms (1x) to 45 ms (6x) in stacked mode, below the 50 ms switch. So the 30 fps budget was met with the proxy only in `active-only` mode up to 4x. **The real mid-range phone check is pending (owner step); no phone result is claimed.**

Recommendation: the isometric SVG renderer is not needed in Initial Mode on the strength of this proxy. The text fallback plus the steps list works without WebGL. Build the SVG renderer if the owner's phone shows below 30 fps in `active-only` mode, or if the WebGL-unavailable case matters for the demo. Default for the navigation screen: use `active-only` on phones unless the owner's phone check passes in `stacked`.

## Deviations

- The second layout fixture is the existing `data/fixtures/valid/layout-mini.json`; no new fixture was needed.
- The probe is on by default and can be turned off with `?probe=off` on the dev page (used for the throttled perf runs).
- `window.__mapPerf` has `probeMs` and `renderFrame` in addition to the fields in the design.

## Consequences

Initial JavaScript is unchanged (125.0 KB gzip over all production JS files, no Three.js). The map chunk is loaded only by pages that import `MapView`.
