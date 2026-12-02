# Map architecture (S3, roadmap I-05)

Status: proof of concept, verified on proposed data (the I-03 roster awaits owner approval). Code: `src/features/navigation/map/`. Spec: `.kiro/specs/s3-map-poc/`. Decisions: `docs/decisions/0016-s3-map-choices.md`.

## Structure

| File | Role |
|---|---|
| `types.ts` | `MapRendererProps` (the renderer interface), `MapData`, `MapMarker`, `RendererStatus` |
| `map-data.ts` | Pure: builds `MapData` from parsed floors, layouts, stores and graph nodes |
| `load-real-map-data.ts`, `dev/demo-route.ts` | Read `data/*.json` with `import.meta.glob`. Only the dev page and tests import them |
| `geometry.ts` | Pure: layout to plain shapes (corridor segments, shop rects, door-gapped partition walls, shell, voids, gardens, fire cores, facilities, pillars). No Three.js |
| `floor-visibility.ts` | Pure: `stacked` or `active-only` floor detail and opacity, and the side-view slab list |
| `route-lines.ts` | Pure: engine `Route` to one polyline per floor, floor-change points and vertical links |
| `labels.ts`, `capability.ts`, `map-colours.ts` | Label fitting and zoom scope; WebGL2 check, frame probe and renderer decision; colours mirroring `tokens.css` |
| `MapView.tsx` | Public component: capability check, lazy renderer, fallback notice, floor tabs, side view, camera buttons, frame label, accessible name and description |
| `FloorSideView.tsx`, `FallbackNotice.tsx` | DOM floor controls (S0b `Tabs` plus slab buttons) and the fallback text |
| `three/` | The lazy chunk. `ThreeMapRenderer.tsx` (default export), `FloorMesh`, `RouteLine`, `MarkerLayer`, `CameraRig`, `Instanced`, `textures`, `camera-state` |

Only `three/` imports Three.js or `@react-three/fiber`; `boundaries.test.ts` enforces it, and that nothing in `src/` imports `design/` or `raw_references/`.

## How a second renderer plugs in

Implement a component with `MapRendererProps` (in `types.ts`): data, active floor, floor mode, route, markers, selected store IDs, reset token, reduced motion, and `onStatusChange` (`loading`, `ready`, `unavailable`). Then change the one `lazy(() => import(...))` line in `MapView.tsx`, or make `choice === 'fallback'` render it instead of `FallbackNotice`. Geometry, floor visibility and route lines are renderer independent, so an isometric SVG renderer reuses them. The SVG renderer is not built (approved scope).

## Scene

Layout x maps to scene x, layout y to scene z (south positive), floor order times 5 m to scene y. Camera: perspective, 40 degrees elevation, own pointer controls (drag pans, right button or shift rotates, wheel or pinch zooms, twist rotates), yaw within plus or minus 45 degrees, distance limits, pan limited to the floor, eased unless reduced motion. Buttons (zoom, rotate, reset) give the same actions without gestures. The route, route labels and markers draw on top of walls (depth test off) because 3 m partitions would otherwise hide the corridor behind them. Frame loop is `demand`; it stops when the tab is hidden; DPR is capped at 2.

Non-active floors in `stacked` mode draw only faded (0.18) shop and corridor rectangles, no walls, no slab (the full slab was the largest fill-rate cost; see decision 0016).

## Tokens and contrast notes

`map-*` tokens were added to `src/ui/tokens.css` with the exact values of `design-system-screens.md` section 4; `map-colours.ts` mirrors them and a test keeps both equal. `map-bg` repeats `night`, `map-selected` repeats `accent`, `map-route` repeats `route`, `map-wall-line` repeats `border-soft`.

| Pair | Ratio (computed with `src/ui/contrast.ts`, tested) |
|---|---|
| Ink label text on each of the eight store category colours | at least 4.5:1 for all eight |
| Ink on `map-shop-floor`, ink on `route` | at least 4.5:1 |
| Frame label `night-text` on `night-base` pill | about 17:1 (pill, so the scene behind never lowers it) |

Category is never the only signal: every store has its name on the board and facilities pair a Lucide glyph with a text label. Category groups map to the eight palette colours in `map-colours.ts` (for example `accessories-jewellery` uses fashion, `supermarket` uses food).

## Limits

The map is decorative plus supplementary: the steps list (I-11) carries all information. It shows the last confirmed position only (the Bix marker is a labelled placeholder disc, never a drawn Bix). Tap-to-pick on the map is built (S6, I-09) on this interface through the optional `onFloorPoint` prop of the 3D renderer.
