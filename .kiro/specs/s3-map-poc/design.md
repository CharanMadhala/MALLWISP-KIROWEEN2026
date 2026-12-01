# Design Document: S3 3D Mall Map Proof of Concept

Roadmap: I-05. Mode: Initial. Requirements: `requirements.md`. Approved with the 2026-12-03 batch.

## 1. Architecture

```
src/features/navigation/map/
  types.ts                 MapRenderer props, MapData, MapMarker, CameraMode, FloorMode, RendererStatus
  map-data.ts              pure: build MapData from layouts + stores + graph (no JSON import here)
  load-real-map-data.ts    imports data/*.json (only used by the dev page and tests; sits in the lazy chunk)
  geometry.ts              PURE builder: FloorLayout -> FloorGeometry (plain arrays, no three.js, no WebGL)
  floor-visibility.ts      PURE: FloorMode + active floor + selected-store floors -> opacity per floor
  route-lines.ts           PURE: Route + graph nodes -> polyline per floor, arrow, floor-change points
  labels.ts                PURE: label text fitting (truncate long names), label priority at zoom
  map-colours.ts           map-* constants (mirrors tokens.css, test keeps them in sync)
  capability.ts            checkWebGl2(factory), probeFrameTime(sampler), decideRenderer(): 'webgl' | 'fallback'
  MapView.tsx              public component: runs capability check, lazy-loads ThreeMapRenderer or shows fallback notice
  FallbackNotice.tsx       text notice "The 3D map is unavailable on this device. Use the steps list." (SVG renderer not built)
  FloorSideView.tsx        accessible side multi-floor control (S0b Tabs for the floor tabs + stacked slab buttons)
  three/ThreeMapRenderer.tsx   default export, the lazy chunk: R3F Canvas, scene, camera, markers
  three/FloorMesh.tsx, RouteLine.tsx, MarkerLayer.tsx, CameraRig.tsx, labels as <Html>-free sprites (see 4)
  dev/main.tsx, dev/MapDemo.tsx   dev page (map.html), demo route + controls + perf probe hook
```

`MapRenderer` interface (`types.ts`): props `{ data: MapData; activeFloor: FloorId; onActiveFloorChange(f); floorMode: 'stacked'|'active-only'; route?: Route; markers: MapMarker[]; selectedStoreIds: string[]; cameraResetToken: number; reducedMotion: boolean; onStatusChange(s: RendererStatus) }`; `RendererStatus = 'loading'|'ready'|'unavailable'`. A future SVG renderer implements the same props. Nothing outside `map/` imports Three.js. `src/domain` is untouched except for reading the existing public routing exports.

## 2. Data flow

Layout JSON (validated by the S1 Zod schema at load in `load-real-map-data.ts`) -> `buildFloorGeometry(layout)` (pure) -> `FloorGeometry` = `{ floor, extent, corridors: Rect/Poly[], units: {id, rect, entrance, wallH}[], voids, gardens, fireCores, facilities: {id,type,at,rect?}[], pillars }` -> meshes. Corridor polylines become rectangles per segment using `widthM`. Store names and category groups come from `stores.json` through `MapData.stores` (id to `{name, group}`); category colour from the store category palette (design-system-screens section 4). Units not in `stores` render neutral with no label. No mall constants in code: floor list and order come from `MapData.floors`; heights (3 m partitions, 4 m shell, 5 m floor-to-floor) are named constants from `mall-data.md` 6A in `geometry.ts`.

Route: `route-lines.ts` walks `route.legs[].steps` (PathStep node ids and floors) and looks up node x,y in `graph.nodes`, grouping consecutive same-floor points into one polyline per floor. Connector steps produce a floor-change marker at the connector node and a vertical segment between the floors when floors are stacked. Route is drawn on the active floor only (plus vertical segment stubs); other floors show their segment at the faded opacity.

## 3. Scene and look

- Coordinates: layout x to scene x, layout y to scene z (south positive), floor index times 5 m on scene y. Floors share the origin so slabs align. Units metres.
- Camera: perspective, polar angle so the elevation is 40 degrees (allowed 35 to 45); azimuth rotate limited to plus or minus 45 degrees from the default; zoom limited by distance; pan clamped to the floor extent. Own small `CameraRig` (pointer drag to pan, wheel and pinch to zoom, two-finger or right-button rotate, buttons for zoom in, zoom out, reset). No drei and no OrbitControls dependency (OrbitControls ships in `three/examples`; allowed to import it from `three/examples/jsm` because `three` is approved, if smaller than custom). The coder chooses; the choice and size go in decision 0016.
- Floor surfaces: corridor `map-corridor`, shop floor `map-shop-floor` tinted by category group, garden `map-atrium`, voids drawn as holes (floor slab built as a Shape with hole paths, or void rectangles omitted from a tiled floor) with a `map-void` darkened plane below the next floor, walls white with `map-wall` edge lines, scene background `map-bg`.
- Walls: one `InstancedMesh` of boxes per floor for all partitions (units edges, 3 m) and shell (4 m). Active floor gets full detail (walls, labels, markers, facility glyph sprites). Non-active floors in `stacked` mode: slab and partition footprint only, one merged material at `map-faded-opacity` 0.18. In `active-only` mode other floors are not rendered.
- Selected destination stores use `map-selected`; with a route present non-selected stores are desaturated 70 percent (computed in `map-colours.ts`, not by a post filter).
- Route: tube or flat ribbon mesh in `route` colour with a darker outline ribbon (ink) and a cone arrowhead at the end of the active-floor polyline.
- Labels: canvas-texture sprites created once per store name (cached), mixed case, size scaled by camera distance, hidden below a minimum screen size, long names truncated by `labels.ts` (max 18 chars plus ellipsis). The canvas is drawn with the self-hosted Inter 600 font after `document.fonts.ready`. Facility markers: Lucide glyph drawn as a canvas texture from the same Lucide icon node data (`lucide-react` exports icon nodes; render path data to canvas via `Path2D`) with a text label under it, so glyph plus label hold. Facility types: lift, escalator, stairs, toilets, seating, food, entrance. Fire exits and fire stairs use a distinct safety style (outlined ring, "Fire exit" text) and are never part of any route.
- Bix marker: labelled placeholder (round disc in `bix-violet` with the text "Bix" and a `route` ring). Never a code-built Bix figure; the I-14 sprite replaces it later. It sits at the node given in `markers` of kind `bix` (last confirmed position).
- Frame label: HTML overlay (outside the canvas) text "Schematic map, not an official floor plan". The canvas has `role="img"`, an `aria-label`, and a visually hidden description ("Schematic three-quarter map of floor X ... see the steps list for all directions").

## 4. Floor control and side view

`FloorSideView.tsx` is DOM, not 3D: S0b `Tabs` with the five floor codes, plus a vertical stack of five slab buttons (small CSS slabs) showing the active slab highlighted, floors with selected stores marked with a dot and the text "has stops", and others at reduced opacity. Tapping a slab calls `onActiveFloorChange`. Both controls share state through the controlled `activeFloor` prop.

## 5. Capability check and fallback decision

`checkWebGl2(createCanvas)` creates a canvas, requests `webgl2`, returns `{ ok: true } | { ok: false, reason }`. `probeFrameTime(runFrames)` renders N=30 warm frames and returns median frame ms. `decideRenderer(cap, probe)`: `fallback` when WebGL2 missing, context lost, or median frame time above 50 ms (below 20 fps) on the probe, else `webgl`. All three take injected functions so they unit-test with stubs. `MapView` reports `unavailable` via `onStatusChange` and renders `FallbackNotice`. The SVG renderer is not built (approved); decision record `docs/decisions/0016-s3-map-choices.md` records the budget result and that the SVG renderer is deferred, plus the three/R3F choice, camera approach and CSP result. If CSP needed any change, stop and ask (none expected: no workers, no blob).

## 6. Lazy loading and chunks

`MapView` uses `React.lazy(() => import('./three/ThreeMapRenderer'))`. Only the dev page imports `MapView`, and the production entry never imports `map/` (verified by checking `dist/` for no `three` string and sizes). Map chunk gzip is measured with `gzip -c | wc -c` on every JS file reachable from the map entry in `dist-gallery`; budget 600 KB. The initial JS of the production `dist` must stay at or below 200 KB gzip (currently about 129 KB). The real `data/*.json` is imported by `load-real-map-data.ts` inside the dev entry only; the report states the data size and that the later navigation screen will load it lazily.

## 7. Performance measurement

`dev/MapDemo` exposes `window.__mapPerf` (dev page only): `{ firstFrameMs, startPanTest(durationMs), result }` and shows draw calls and triangles from `gl.info.render`. Playwright script `e2e/map-perf.spec.ts` (tagged, desktop project only, not part of the CI default; run explicitly with `npm run test:e2e -- map-perf`) uses a CDP session `Emulation.setCPUThrottlingRate` (4x and 6x), software GL (swiftshader, so absolute fps is pessimistic), pans for 3 s, reads fps. Results go to `docs/testing/s3-verification.md` with the exact environment and the statement that a real-phone result is pending (owner step). Simplifications already in design: instanced walls, non-active floors flattened, DPR cap 2 (`gl dpr={[1,2]}`), `frameloop='demand'` plus invalidate on interaction (continuous only while panning or animating), pause when the tab is hidden (`document.visibilitychange` sets frameloop to `never`).

## 8. Tokens

Add to `src/ui/tokens.css` the `map-*` and `cat-*` tokens from `design-system-screens.md` section 4 (values exactly as listed, no new colours; `map-route` ink outline uses existing ink). `map-colours.ts` mirrors them; a unit test reads `tokens.css` and asserts equal values. Each token gets a contrast or legibility note in `docs/architecture/map.md` (store label text ink on category colours: computed with `src/ui/contrast.ts`, minimum 4.5:1; if a category colour fails, the label sits on a white pill).

## 9. Testing

Unit: `geometry.test.ts` (counts per floor against the layout, heights, coordinates, void handling, empty floor, second fixture layout), `floor-visibility.test.ts`, `route-lines.test.ts` (route with two floor changes, start on a floor not in the route, empty route), `labels.test.ts`, `capability.test.ts` (stubbed contexts), `map-colours.test.ts` (sync with tokens.css), a real-data test that every layout in `data/` builds and every store id on a layout has a name. A boundary test: files outside `src/features/navigation/map/` do not import `three` or `@react-three/*`, and nothing imports `design/` or `raw_references/`. e2e (`e2e/map.spec.ts`, both projects): load `/map.html`, five floor tabs, switch floor, route line element exposes `data-route-points` count on the canvas wrapper, frame label visible, fallback notice with WebGL disabled (a `page.addInitScript` that makes `getContext('webgl2')` return null, plus the Chromium `--disable-gpu` is not needed), no console errors, no CSP violations using the same CSP helper pattern as `e2e/csp.spec.ts`. Screenshots (390x844, 1280x800, stacked and active-only, route on floor 1 and 2, WebGL-unavailable) written to `docs/testing/s3-screenshots/` by `e2e/map-screenshots.spec.ts` (tagged, run explicitly).

## 10. Risks

Headless Chromium uses software GL, so WebGL2 works but fps is low; the report states this. If three/R3F versions have peer conflicts with React 19.3 stop and report. Real data file size in the map chunk may push over 600 KB gzip; if so, load `data/*.json` through `fetch` of files copied to the dev page output and say so.
