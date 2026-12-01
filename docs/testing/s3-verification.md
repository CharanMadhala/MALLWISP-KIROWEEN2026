# S3 Verification Report

Sprint S3 (`s3-map-poc`), roadmap **I-05** only. Mode: Initial.

**Result in one line: I-05 is verified on proposed data (the I-03 roster awaits owner approval). The real-phone frame-rate check is pending and is an owner step; no phone result is claimed.** The I-05 checkbox in `docs/roadmap.md` stays unticked.

**Environment.** Linux sandbox, Intel Xeon Platinum 8488C. Node **v24.22.1** (nvm; `node --version` was run first). Chromium 159.0.8154.6 headless through Playwright 1.65.1, software GL (SwiftShader), so absolute frame rates are pessimistic and are a proxy, not a phone.

## 1. Commands

| Command | Exit | Notes |
|---|---|---|
| `node --version` | 0 | v24.22.1 |
| `npm ci`, then `npm run ci:build` (before any change) | 0 | Baseline passed |
| `npm run ci:build` (final) | 0 | typecheck, lint, Vitest 66 files and 626 tests, `validate:data`, `vite build` (production JS 415.81 kB, 129.39 kB gzip, unchanged) |
| `npm run validate:data` | 0 | OK, 0 warnings, 2 notes (roster and catalogue awaiting approval) |
| `npm run build:gallery` then `npm run check:sizes` | 0 | Map chunk 243.3 KB gzip; production initial JS 125.0 KB gzip (sum of all production JS files); no Three.js in `dist/` |
| `npm run test:e2e` | 0 | 130 passed, 18 skipped (the explicit-run screenshot and perf specs, plus the earlier skips), `mobile` and `desktop` |
| `S3_SHOTS=1 npx playwright test map-screenshots` | 0 | 14 screenshots |
| `S3_PERF=1 npx playwright test map-perf --project=desktop` | 0 | numbers in section 3 |

## 2. Result per requirement

| Req | Result | Evidence |
|---|---|---|
| 1 Interface and lazy loading | Pass | `MapRendererProps` in `types.ts`; `MapView` lazy-imports `three/ThreeMapRenderer`; map chunk 243.3 KB gzip (budget 600); initial JS 125.0 KB (budget 200) with no Three.js (`check-sizes.mjs`, and `map.spec.ts` "production entry never loads Three.js") |
| 2 Geometry from layouts | Pass | `geometry.test.ts` on all five real layouts and on `layout-mini.json` (second layout, no code change); floor with no stores; void next to a bridge; no mall constants in code |
| 3 Camera and floors | Pass (proxy) | 40 degree elevation (`camera-state.test.ts`), clamps, reset button; `stacked` and `active-only` modes; side view slabs; controlled `activeFloor`; `map.spec.ts` switches floors by tab and by slab button |
| 4 Route, markers, labels | Pass | `route-lines.test.ts` (two floor changes, start on a floor not in the route, empty route, unknown nodes); demo route SC-ROUTE-01 on `graph.json` (LGF, UGF, FF, SF); `data-route-points` checked in e2e; store labels, facility glyph plus text markers, Bix placeholder, stop pins; frame label "Schematic map, not an official floor plan" visible in e2e, also with WebGL blocked; no tracking claim |
| 5 Visual language | Pass | `map-*` tokens added; `map-colours.test.ts` keeps them equal to `tokens.css` and checks 4.5:1 for label text; screenshots reviewed |
| 6 Performance | Measured, below 30 fps in stacked mode on the proxy | Section 3. Simplifications applied. Real phone pending |
| 7 Accessibility | Pass | accessible name and description on the map wrapper; S0b Tabs; buttons for zoom, rotate, reset; `reducedMotion` prop snaps the camera; fallback reports `unavailable` |
| 8 Fallback decision | Pass | `capability.ts` (stubbed tests); e2e with `getContext` blocked shows the notice; decision 0016 |
| 9 Tests | Pass | unit (76 map tests), e2e `map.spec.ts` (4 tests x 2 projects) with CSP policy applied: no console error, violation or foreign request; screenshots not committed as baselines |
| 10 Boundaries and docs | Pass | `boundaries.test.ts`; `netlify.toml` and `design/` untouched; docs updated |

## 3. Measured numbers (desktop 1280 x 800, proxy only)

First frame about 410 to 490 ms in every run. Draw calls 67 (stacked) and 50 (active-only); triangles 15,644 and 9,524. Pan test: 3 s of synthetic pointer drag, renders per second. Raw data: `docs/testing/s3-perf.json`.

| CPU throttle | Floor mode | fps while panning | Warm-frame probe median |
|---|---|---|---|
| 1x | stacked | 28.3 | 35.4 ms |
| 1x | active-only | 43.0 | 24.4 ms |
| 4x | stacked | 23.1 | 41.8 ms |
| 4x | active-only | 33.9 | 29.1 ms |
| 6x | stacked | 20.8 | 44.6 ms |
| 6x | active-only | 29.5 | 33.9 ms |

**Below 30 fps in stacked mode on this proxy, and at 6x in active-only mode (29.5).** Applied from the list in requirement 6.2: instanced walls and props (one draw call per kind), non-active floors simplified (faded rectangles only; the first stacked run was 23.2 fps at 1x before the faded slab was removed), device pixel ratio capped at 2, rendering paused when the tab is hidden (`frameloop` never) and demand rendering. Software GL cost is mostly fill rate, so a phone GPU may behave quite differently; this is why the phone check matters.

## 4. Screenshots

`docs/testing/s3-screenshots/` (two sizes: `mobile-*` at 390 x 844, device scale 3, and `desktop-*` at 1280 x 800): `stacked-LGF-route`, `stacked-FF-route`, `stacked-SF-route`, `active-only-UGF-route`, `active-only-TF-no-route`, `fixture-layout`, `webgl-unavailable`. Reviewed: canvas not blank, route visible through partitions, floors do not overlap, labels readable at 1280. Known cosmetic points: on 390 px the default view opens zoomed in (the floor is 140 m wide) and the user pans; connector labels at one escalator stack close together.

## 5. Open items

- **Owner step, pending:** real mid-range phone frame-rate check of `map.html` (stacked and active-only).
- The data is **proposed** (I-03 roster awaiting approval); every result above is "verified on proposed data".
- The SVG renderer is not built (interface, WebGL2 check and decision only, as approved).
