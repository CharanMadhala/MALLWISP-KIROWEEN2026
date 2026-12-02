# 0028: F1 choices (motion)

Date: 3 December 2026. Status: accepted (autonomous run). The owner answered "yes" to proceeding and asked to see every option before one is finalized. The owner was not present when this was built and may review it in the PR. Roadmap F-01 (motion part only; F-01 stays unticked). Spec: `.kiro/specs/f1-motion`.

Owner rule used for every open detail: build only what the steering already specifies (`design-system-screens.md` section 6, `bix.md` sections 6A and 10); choose conservatively where the steering is silent; ideas beyond it go to the Proposals list below, not to code.

## Options considered

| Topic | Options | Chosen |
|---|---|---|
| Screen change | A: CSS fade plus 8 px slide keyed on the route. B: View Transitions API. C: a transition library | A. B is not available in every target browser; C needs a new dependency |
| Motion engine | CSS keyframes and transitions; Web Animations API; a library | CSS first. JavaScript only for the map (frame loop) and timed flags. No library |
| Planning scene | Extend `PlanningView` in place; a lazy scene module | Lazy `PlanningScene` with the old "Bix thinking" row as the static fallback while loading or if the chunk fails |
| Floor transition | Whole-screen overlay; panel-local scene | Panel-local lift scene inside the instruction panel (never covers controls), lazy, plays after the confirmation is applied |
| Celebration | Canvas confetti; CSS and SVG sparkles | Inline SVG sparkles, lazy, flat shapes with an ink outline (no glow) |
| Map camera | Instant jump; exponential smoothing (existing); timed ease | Timed ease-in-out of 500 ms for programmatic moves (floor change, reset, zoom and rotate buttons). Pointer drags keep the existing smoothing so dragging stays direct |
| Checkpoint | Pulse and hop in the map only; map plus panel | Both: the Three marker hops (parabolic lift, 450 ms) with a one-time size pulse; in the panel Bix hops once and the current step lights up |

## Choices

1. Durations: screen change 180 ms (inside 150 to 200), lift scene 1600 ms, sparkles 1800 ms, camera ease 500 ms (inside 400 to 600), hop and pulse 450 ms. Tokens `--motion-*` in `tokens.css`; unit tests tie the constants to the tokens. Press timings (120 ms transform, 180 ms colour) are untouched.
2. Never blocking: no `pointer-events` lock anywhere; every scene layer is `pointer-events: none`; the first screen of a visit is not animated; the floor confirmation is applied before the lift scene starts; Skip animation and See my route are unchanged.
3. Reduced motion: every animation sits inside `@media (prefers-reduced-motion: no-preference)`, so the final state shows at once (doors open and "Now on X" label, sparkles still, no lane scroll). The global 1 ms rule remains as a second guard. JavaScript motion (marker hop, camera tween) checks `matchMedia`.
4. Lazy loading: planning scene, lift scene and celebration are separate chunks (about 0.5 KB gzip each) behind `LazyScene`, which keeps the static fallback if the chunk fails. Initial JavaScript went from 193.6 KB to 194.8 KB gzip (limit 200).
5. Companion cues are now emitted by real screens: `purchased` (Store, 2.5 s), `floor-transition` (Navigation, while the confirmation is open or the lift plays), `turn` (Navigation, current instruction is a turn), `resumed` (Navigation, 3 s after a resume), `empty` (list, discover, route summary). Priority in Navigation: floor-transition, then resumed, then turn.
6. Honest note on visibility: Store, Navigation and the empty list, discover and route screens already show their own Bix, so the companion yields there (decision 0026). The cues keep state correct and testable, but cause no extra visible sprite. In-screen poses already follow the same situations (Store celebrates when an item is bought; the Navigation panel flies on a connector and points on a turn).
7. Micro-interactions reuse the press tokens: chips and badges ease with `--dur-base` and `--ease`; badges scale in (no opacity change, so contrast never dips); the checkbox tick, card selection and press are unchanged.

## Not built / not fit

- The `turn` and `resumed` cues have no visible companion, by the yield rule.
- The Three route line has no per-segment highlight; the panel's current step and the hop carry the "next segment highlights" requirement. (The route line is a single tube; a per-segment highlight needs route geometry work.)
- There is no SVG fallback map renderer in the app (the fallback is the steps list), so the camera ease applies to the Three renderer only.
- The camera does not auto-pan to the route; the ease covers floor change, reset and the zoom and rotate buttons.

## Proposals (not built, for the owner)

1. Pan the camera to the next checkpoint after each confirmation.
2. A per-segment route highlight (needs the route split into segments in the map data).
3. A longer "lift ride" full-panel scene on floor changes for the demo video.
4. Sound (a soft lift chime), off by default.
5. Page-transition direction (slide left on Back, right on Next).
6. Confetti-style sparkles that fall (needs more shapes than the current eight).

## Verification note
The final run (ci:build 1162 tests, full e2e 558 passed, check:sizes, validate:data) and revert experiments are in `docs/testing/f1-motion-verification.md`. The experiments exposed two weak unit tests (the cue wiring guard counted commented-out code; the easing test did not pin exact values). Both were fixed.
