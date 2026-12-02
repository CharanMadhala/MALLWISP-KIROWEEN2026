# F1 Requirements: Bix companion (option A built, option B preview)
Roadmap: F-01 (Bix companion part only; F-01 stays unticked). Mode: Final.
Approval: given in the autonomous run. The owner answered the planning questions in `raw_references/2026-12-02_handover-4.md` section 8 (relax `bix.md`; option A built fully; option B preview only; options C and D on hold) and was NOT present when this spec was written. The owner may review it in the PR. The owner allowed Final Mode before Initial Mode is declared complete. No push, no deploy, no live AI call. Node 24.22.1 only.

## 1. Objective
Give MallWisp a site-wide Bix companion that reacts to the state of the app, using only the approved sprite cutouts, and let the owner compare it with a 2.5D three.js presentation of the same sprites before choosing a direction.

## 2. User problem
Bix appears only in fixed spots on some screens. The owner wants him to feel alive and helpful across the site without ever getting in the way, and wants to see every option before choosing one.

## 3. Scope
In: option A (2D sprite companion, in the app); option B (2.5D preview on a dev page, not in the app); the Hide Bix setting; relaxing `bix.md`; decision 0026; tests; report. Out: switching the app to B; option C (`.glb` model) and option D (Rive or Lottie rig), both on hold and described only as "needs owner-supplied assets"; new Bix art or poses; new dependencies; the other F-01 motions (a later sprint).

## 4. Functional requirements
- FR1 (state to pose) A pure mapping turns app state (route, paused, resume, and cues from screens) into a companion state, a pose from the eight approved poses or one of three composed expressions, and a line of about ten words or fewer. Mapping: welcome and resume use friendly wave or flying wave; thinking for AI work, matching and location resolving; confused for no match, ambiguous location and errors; pointing for navigation turn guidance; flying for planning and floor transitions; resting when paused and in empty states; celebrating for route ready, purchase and completion.
- FR2 (composed expressions, `bix.md` section 5) Route planning = thinking plus a route-line overlay or map card. Floor transition = flying moving vertically in front of a lift door. Curious = friendly wave tilted slightly with a question-mark or sparkle accent. No new art: sprites plus CSS and Lucide shapes only.
- FR3 (idle behaviour) Gentle idle "free will": float, bob, tilt, glide to a free spot, and occasionally look around (a small tilt and the curious expression). All JavaScript-scheduled. Nothing delays or blocks an action.
- FR4 (never in the way) The companion never overlaps a control or a sticky bar, never covers map controls, and never takes pointer events (`pointer-events: none`). It chooses among candidate spots that do not intersect any visible interactive element or sticky or fixed element, re-checks on scroll, resize and layout change, and hides itself when no free spot exists. On a phone (560px and below) it is smaller and uses corner spots only.
- FR5 (no duplicates) If the current screen already shows a Bix sprite in its own layout, the companion yields (is not rendered), so Bix appears once on screen. Existing in-screen placements keep working unchanged.
- FR6 (night rule) A pose approved on night (`nightApproved` in the manifest: friendly wave, flying wave, flying, thinking) may appear directly on a dark background. Every other pose sits on a light tile whenever the background under it is dark. The decision uses the manifest, not a second list.
- FR7 (speech bubbles) Short bubbles use the existing `Bubble` component, beside the sprite, never over controls, and appear on a state change only.
- FR8 (Hide Bix) A "Hide Bix" switch in the footer (and in the navigation "More actions" sheet, because the footer is hidden there) hides the companion and the in-screen sprites. The setting persists in its own validated localStorage key (`mallwisp.bix.v1`), survives Start over, and an invalid stored value means "shown". The map position marker stays: it is a functional marker, not decoration.
- FR9 (reduced motion) With `prefers-reduced-motion: reduce` the companion is static: no animation, no glide, no scheduled idle moves; the pose and the line still follow the state.
- FR10 (option B preview) A dev page `bix-companion.html` (gallery build mode only) shows option A and option B side by side with a pose and state switcher and a light or night surface switch. Option B renders the same sprites as textured cards with depth, a small tilt following the pointer, soft parallax and a hard flat shadow (no blur, no glow), through a lazy-loaded chunk. Cards for options C and D say "On hold: needs owner-supplied assets". The production app never loads option B.
- FR11 (steering) `.kiro/steering/bix.md` allows a site-wide companion and JavaScript-driven motion strictly where it enhances the look, keeps every hard rule, and describes the Hide Bix switch. Decision 0026 records the change, the options considered, and what was not built.

## 5. Hard rules kept (from `bix.md` section 4)
Never redesign, recolour, distort or re-proportion Bix. Never build him from code primitives. Never cover or block controls. Never replace text instructions (the bubble repeats nothing that is only in the bubble). Never claim a live position: the companion sits at screen corners and says nothing about where the shopper is.

## 6. Data and AI
No data change. No AI call; screens already produce their states with the scripted provider in tests.

## 7. Edge cases
No free spot (hidden); sprite file fails to load (the existing placeholder is not shown for the companion, the companion hides); Hide Bix on and a screen's in-screen sprite (hidden too); stored preference corrupted (shown); WebGL missing on the preview page (option B shows a plain note); reduced motion; dialogs open (the scrim covers the companion, which sits below dialogs).

## 8. Acceptance criteria
- AC1 Unit tests cover the state-to-pose mapping (every state, all eight poses and three expressions reachable, night rule, line length), free-spot picking, dark-background detection and the preference parser.
- AC2 e2e at 390, 768 and 1280: on every screen the companion (when shown) does not intersect the primary action or any control, never takes pointer events, and never appears together with an in-screen Bix sprite.
- AC3 e2e: Hide Bix removes the companion and persists across reload and Start over; reduced motion leaves no running animations on the companion.
- AC4 The axe spec passes with the companion present.
- AC5 `npm run ci:build`, `npm run validate:data`, `npm run check:sizes` (initial JS 200 KB gzip or less, no Three.js in production) and `npm run test:e2e` (mobile, desktop, tablet) pass on Node 24.
- AC6 Screenshots of option A and option B exist for the owner. The review is independent and on Node 24.
