# F1 Design: Bix companion
Roadmap: F-01 (part). Mode: Final.

## 1. Options considered (the owner asked to see all of them)
| Option | What | Status |
|---|---|---|
| A | 2D sprite companion reacting to app state, DOM, CSS plus JS motion | Built in the app |
| B | 2.5D cards in three.js with depth, tilt, parallax and a hard shadow | Preview page only |
| C | Real `.glb` 3D model | On hold: needs an owner-supplied asset (`bix.md` section 11 pass criteria) |
| D | Rive or Lottie rig | On hold: needs an owner-supplied rig and a runtime approval |

## 2. Modules (all under `src/features/bix/`, `src/ui/` only for the switch use)
- `companion-state.ts` (pure): `CompanionState`, `CompanionCue`, `deriveCompanion({ pathname, paused, cue })` returning `{ state, pose, expression, line }`; `STATE_TABLE`; `needsTile(pose)` reads `BIX_MANIFEST` (`nightApproved`).
- `bix-preference.ts`: Zod-validated `{ v: 1, hidden: boolean }` in `localStorage['mallwisp.bix.v1']`; a small Zustand store `useBixPreference` (`hidden`, `setHidden`). Invalid or missing means shown. Not part of the session, so no `schemaVersion` bump and no e2e seed change, and Start over does not clear it.
- `bix-cue-store.ts`: Zustand store `{ cue }` and the hook `useBixCue(cue)` which sets the cue while a screen is mounted and clears it on unmount. Screens push cues only (route summary: route ready is celebrating, recalculating is route planning, no route is confused; location: resolving is thinking, ambiguous or failed is confused; discover: no match is confused).
- `free-space.ts` (pure): `intersects(a, b, margin)`, `pickSlot(candidates, avoid, viewport)` returns the first candidate with no intersection or `null`; `candidateSlots(viewport, size, isPhone)` gives corners first on a phone and corners plus edge midpoints elsewhere, ordered by a preference that keeps the current slot when still free (sticky choice, so he does not jump around).
- `surface.ts` (pure plus one DOM helper): `isDark(rgb)` by relative luminance below 0.2; `surfaceAt(x, y, ignore)` walks `document.elementsFromPoint` to the first non-transparent background.
- `BixCompanion.tsx` plus `BixCompanion.module.css`: fixed container (`z-index` below sticky bars and dialogs, `pointer-events: none`), `data-testid="bix-companion"`, attributes `data-bix-state`, `data-bix-pose`, `data-bix-placed`, `data-bix-motion` (`static` or `live`). Renders `BixSpriteView` (sticker treatment, `surface` from `surfaceAt`, light tile when `needsTile` and dark), the expression components, and a `Bubble`. Motion uses the Web Animations API from a small scheduler (`idle-scheduler.ts`: pure timing and choice with an injectable random and clock, unit tested): bob, tilt, glide (re-pick a slot, animate position), look around. Under reduced motion no scheduler runs.
- `expressions/RoutePlanning.tsx`, `FloorTransition.tsx`, `Curious.tsx`: composition only (sprite plus an inline SVG route line or a card with a lift door made of plain shapes, or Lucide `CircleHelp` or `Sparkles`). The sprite is never redrawn.
- `HideBixSwitch.tsx`: the `Switch` from `src/ui` bound to the preference.
- `dev/BixCompanionDemo.tsx`, `dev/main.tsx`, `dev/Bix25D.tsx` (lazy), `bix-companion.html` at the repository root, added to the gallery build inputs in `vite.config.ts`.

## 3. Wiring
- `RootLayout` renders `<BixCompanion />` after `<Outlet />` (inside the shell, outside `main`).
- `BixSprite` gets `data-bix-sprite` on its image and placeholder (the yield rule looks for `main [data-bix-sprite]`, ignoring the companion's own, which uses `BixSpriteView` with `data-bix-companion`). `BixSprite` returns `null` when Bix is hidden; `BixSpriteView` is unchanged.
- The yield check runs on route change and through a `MutationObserver` on `main` (debounced).
- `Footer` gets the switch (Footer test updated); `ActionSheets` in navigation gets the same switch in "More actions".

## 4. Placement algorithm
1. Build the avoid list: bounding boxes of visible `a[href], button, input, select, textarea, summary, [role='button'], [role='switch'], [role='tab'], [tabindex]:not([tabindex='-1']), [data-bix-avoid]`, plus every visible element whose computed position is `fixed` or `sticky` (the sticky bars and the header), plus `canvas` elements (the map), minus the companion.
2. Candidates: phone, four corners; otherwise four corners and left and right edge midpoints, inset by 8 px, sized to the sprite plus the bubble when shown.
3. `pickSlot`; none free means `data-bix-placed="false"` and `visibility: hidden`.
4. Re-run on route change, resize, scroll (rAF throttled), DOM mutation and every glide. Moving uses a 400 ms transform animation (none under reduced motion).

## 5. Sizes and surfaces
Phone 56 px tall, others 88 px (the manifest files 256 px wide are enough; no upscaling past the file width). Bubble max about 10 words, shown 4 s on a state change. Light tile: `--paper` face, 2px ink border, `--r-md`, hard ink offset (the press-motif depth, no soft shadow).

## 6. Option B (preview)
`Bix25D.tsx` (lazy, React Three Fiber): an orthographic-ish perspective scene with three layers: a paper card plane at the back, the sprite as a textured plane slightly forward (with a white outline plane behind it, offset), and a flat dark shadow plane under it (solid colour, no blur). The group tilts toward the pointer by at most 8 degrees with damping, parallax shifts layers by depth, a slow bob runs unless reduced motion (then a static frame). `frameloop="demand"`; repaints on pointer move and during the bob timer; pauses when the tab is hidden. Texture comes from `resolveBixSpriteAsset` (same approval rule). `check-sizes.mjs` prints the lazy chunk size (budget 600 KB gzip, informational for a preview).

## 7. Risks
- Scroll re-checks cost: limited to rAF throttle, one `getComputedStyle` pass over `main *` per check (a few hundred elements).
- The companion hides on busy screens: acceptable and honest; the gallery demo page shows every state.
- `style-src 'self'`: positions are set through the CSSOM and the Web Animations API (allowed), never through `style=` markup.
