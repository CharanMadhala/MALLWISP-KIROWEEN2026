# F1 Design: Motion
Roadmap: F-01 (motion part). Mode: Final.

## 1. Options considered (the owner asked to see all options)
| Topic | Options | Chosen (conservative) |
|---|---|---|
| Screen change | A CSS fade plus 8 px slide on route change; B View Transitions API; C a transition library | A. B is not supported in all target browsers and C needs a dependency |
| Motion engine | CSS keyframes and transitions; Web Animations API (already allowed by `bix.md`); a library | CSS first, WAAPI where JS drives it (camera, hops). No library |
| Planning scene | Extend `PlanningScreen` in place; separate lazy scene module | Lazy `PlanningScene` loaded by `PlanningScreen`, with a static fallback while loading or on failure |
| Floor transition | Overlay on the whole screen; panel-local scene | Panel-local lift scene inside the navigation panel area (never covers controls), lazy |
| Celebration | Canvas confetti; CSS and SVG sparkles | CSS and SVG sparkles, lazy |
| Camera | Instant jump (today); eased tween | Eased tween, 400 to 600 ms, pure easing function in `src/features/navigation/map/camera-ease.ts` |
Items with no steering detail go to the Proposals list of decision 0028.

## 2. Modules
- `src/ui/motion/tokens` (in `tokens.css`): duration and easing variables for screen change (`--motion-screen: 180ms`) and scene motion; press tokens untouched.
- `src/app/ScreenTransition.tsx` + CSS: keyed wrapper around `<Outlet />` in `RootLayout` applying a fade and slide class on pathname change; `pointer-events` untouched; under `prefers-reduced-motion` the class has no animation.
- `src/features/planning/scene/` (lazy): `stage-progress.ts` (pure: planner stage list to segments `done | active | waiting`, never percentages), `PlanningScene.tsx` (store lane scroll, Bix glide via CSS transform, press-style segments).
- `src/features/navigation/floor-transition/` (lazy): `FloorTransition.tsx` (two door panels, Bix `flying` moving up or down, floor label swap); direction from `from` and `to` floor order.
- `src/features/navigation/checkpoint-motion.ts` (pure: which node and segment to highlight) plus map marker pulse (CSS class on marker, and in the Three renderer a scale tween driven through the renderer interface) and Bix hop.
- `src/features/completion/Celebration.tsx` (lazy): SVG sparkle shapes, plus Bix celebrating from existing `DoneScreen`.
- `src/features/navigation/map/camera-ease.ts` (pure) used by `ThreeMapRenderer` and the SVG renderer.
- Micro-interactions: CSS classes in the existing UI components (Checkbox tick already; add chosen-state and badge-appear transitions using press timings).

## 3. Cue wiring (FR8)
| Cue | Producer | Companion visibility |
|---|---|---|
| `purchased` | `StoreScreen` on mark bought, via `useBixCue` for 2.5 s | Store shows its own Bix, so the companion yields; the in-screen Bix already switches to `celebrating` (existing). The cue keeps state consistent for reset on unmount |
| `floor-transition` | `NavigationScreen` while `confirm === 'floor'` | Companion yields (own Bix); the lift scene shows the flying pose |
| `turn` | `NavigationScreen` when the current instruction is a turn | Companion yields; panel pose `pointing` already follows |
| `resumed` | `NavigationScreen` after resume confirmed, 3 s | Companion yields |
| `empty` | Empty states of list, discover and route summary | Companion shows resting |
Honest note: on Store and Navigation the cues have no visible companion effect because of the yield rule; they are emitted so the state is correct and testable.

## 4. Reduced motion
Every animation class sits inside `@media (prefers-reduced-motion: no-preference)` or is neutralised by the global 1 ms rule; JS-driven motion checks `matchMedia` and sets final state at once.

## 5. Budget and loading
Lazy chunks via `React.lazy`; fallback is the static content. `check:sizes` extended to print the new lazy chunk sizes (informational). Initial JS must stay at or below 200 KB gzip (baseline 193.6 KB).

## 6. Risks
Initial JS headroom is about 6 KB: the screen transition and cue wiring must be tiny. Three renderer pulse and camera changes risk the map spec: keep the renderer interface stable. Animation must never intercept pointer events: scene layers use `pointer-events: none`.
