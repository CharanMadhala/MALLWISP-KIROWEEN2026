# F1 Requirements: Motion
Roadmap: F-01 (motion part only; F-01 stays unticked). Mode: Final.
Approval: given in the autonomous run. The owner answered "yes" to proceeding, asked to see all options before finalizing one, and was NOT present when this spec was written. Owner rule for F-01: build only what the steering already specifies (`design-system-screens.md` section 6 motion catalogue, `bix.md` sections 6A and 10); every detail the steering leaves open is chosen conservatively, and any idea beyond it goes to the Proposals list in decision 0028, not to code. The owner may review this in the PR. No push, no deploy, no live AI call, no new dependency. Node 24.22.1 only.

## 1. Objective
Add the Final Mode motion listed in the motion catalogue, with static equivalents under reduced motion, without delaying any action and without growing initial JavaScript past 200 KB gzip.

## 2. User problem
Screens change abruptly, planning and floor changes look plain, and the Bix companion has cues that no screen emits (`docs/testing/f1-semantic-review.md`, finding 1).

## 3. Scope
In: (1) screen change; (2) rich planning scene; (3) rich floor transition; (4) checkpoint confirmed; (5) celebration; (6) map camera; (7) micro-interactions inside the press motif; (8) wiring the companion cues `purchased`, `floor-transition`, `turn`, `resumed`, `empty` into real screens. Out: new art or poses, new dependencies, switching Bix to option B, press timings changes, anything not in steering (goes to Proposals in decision 0028).

## 4. Functional requirements
- FR1 Screen change: 150 to 200 ms fade or slide (180 ms fade plus 8 px slide). Never blocks input: the new screen is interactive immediately; no `pointer-events` lock; focus handling in `RootLayout` is unchanged.
- FR2 Planning scene (rich): store lane scroll, Bix glide, progress segments tied to the real planning stages. No fake percentages; the scene never extends planning time and "Skip animation" and "See my route" keep working.
- FR3 Floor transition (rich): lift doors close and open, Bix rises or descends, the floor label changes. Shown with the existing floor-change confirmation; the confirm action is never delayed (the animation runs after the tap, not before).
- FR4 Checkpoint confirmed: marker pulse, Bix hops to the next node, next segment highlights. Position stays the last confirmed one (Bix is not a live position).
- FR5 Celebration: sparkle shapes (CSS or inline SVG, not new art) plus Bix celebrating, on completion and, small, on purchase.
- FR6 Map camera: eased pan and zoom to the active floor or route (both renderers where a camera exists; the SVG fallback uses an eased viewBox or transform).
- FR7 Micro-interactions: small state transitions (checked, selected, chosen, badge appear) that reuse the press timings (120 ms transform, 180 ms colour, same easing) and never change them.
- FR8 Companion cues: `purchased` from Store when an item is marked bought; `floor-transition` while the floor-change confirmation is pending in Navigation; `turn` for a turn instruction; `resumed` after resume; `empty` on empty states. Store and Navigation already show their own Bix, so the companion yields there (existing yield rule). Document per screen which cue is visible (yielded screens keep the in-screen Bix; the cue still sets state for the Bubble-less in-screen pose where applicable, else it is a no-op) in design.md.
- FR9 Reduced motion: each item above has a static equivalent (final state shown at once, 1 ms transitions, no loops).
- FR10 No soft glows on components; glow only inside scenes. No `style=` markup (CSP `style-src 'self'`): use classes, the CSSOM and the Web Animations API.
- FR11 Performance: the planning scene, celebration and floor transition code are lazy-loaded chunks; the 200 KB initial limit holds (`npm run check:sizes`).

## 5. Data and AI
No data change. No AI call.

## 6. Edge cases
Reduced motion; hidden tab (timers pause); rapid repeated taps (animation restarts, action never queued behind it); lazy chunk fails to load (the screen works without the scene); Hide Bix on (sprites hidden, shapes stay); sticker or Bix assets missing.

## 7. Acceptance criteria
- AC1 Unit tests for pure parts (stage-to-segment mapping, camera easing and target, cue selection, durations within 150 to 200 ms for screen change).
- AC2 e2e at 390, 768 and 1280: actions work with no wait during every animation; reduced motion leaves no running animations (`document.getAnimations()`); screen change leaves the next screen clickable at once.
- AC3 Axe specs pass.
- AC4 `npm run ci:build`, `validate:data`, `check:sizes` (initial JS at most 200 KB gzip) and the full `test:e2e` (mobile, desktop, tablet) pass on Node 24.
- AC5 Screenshots and short notes in `docs/testing/f1-motion-screenshots/` and `docs/testing/f1-motion-verification.md`; independent review on Node 24.
