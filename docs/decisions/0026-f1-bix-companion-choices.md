# 0026: F1 choices (Bix companion)

Date: 3 December 2026. Status: accepted (autonomous run). The owner answered the planning questions in the handover (relax `bix.md`; build option A fully; option B as a preview only; options C and D on hold) and was not present when the spec was written; the owner may review this record in the PR. Roadmap F-01 (Bix companion part only; F-01 stays unticked). Spec: `.kiro/specs/f1-bix-companion`.

## Context

Bix appeared only in fixed spots on some screens. The owner wants him to feel alive and helpful across the site without ever getting in the way, and wants to compare the options before choosing a direction.

## Options considered

| Option | What | Outcome |
|---|---|---|
| A | 2D sprite companion that follows app state (DOM, CSS and JavaScript-scheduled motion) | Built in the app |
| B | 2.5D cards in three.js: the approved sprites as cards with depth, tilt towards the pointer (max 8 degrees, damped), soft parallax, hard flat shadow (no blur, no glow); static under reduced motion, paused on a hidden tab, text note without WebGL | Built as a lazy preview on `bix-companion.html` (gallery build only); never loaded by the production app, which stays on A |
| C | Real `.glb` 3D model | On hold: needs an owner-supplied asset that passes `bix.md` section 11 |
| D | Rive or Lottie rig | On hold: needs an owner-supplied rig and a runtime approval |

## Choices

1. **`bix.md` relaxed, hard rules kept.** A site-wide companion and JavaScript-driven motion (Web Animations API) are allowed where they enhance the look. Never redesign or recolour, never build from code primitives, never cover controls, never replace text instructions, never claim a live position. New section 6A describes the companion.
2. **Never in the way, by measurement.** The companion takes no pointer events and picks among corner and edge spots that intersect no visible interactive, fixed, sticky or canvas element. No free spot means it hides. On phones it is smaller and uses corners only. It is not rendered when the screen already shows its own Bix sprite (once only).
3. **Night rule from the manifest.** `nightApproved` poses may sit on dark backgrounds; others sit on a light tile when the surface under them is dark. No second list of poses.
4. **State to pose is a pure function.** Screens push only cues (route ready, recalculating, no match, resolving, ambiguous). No new art: composed expressions use the sprite plus CSS shapes and Lucide icons.
5. **Hide Bix.** A switch in the footer and the navigation "More actions" sheet. Stored in its own key `mallwisp.bix.v1` with a Zod-validated value, outside the session: no `schemaVersion` bump, and Start over keeps it. An invalid value means shown. The map position marker stays because it is functional.
6. **Reduced motion.** The companion is static: no animation, no glide, no scheduler. Pose and line still follow state.

## Not built

Options C and D. Switching the app to option B. New poses or art. The other F-01 motions.

## Consequences

- One more Zustand store and one fixed element in the layout; initial JavaScript budget (200 KB gzip) is checked by `npm run check:sizes`.
- The companion hides on crowded screens, by design.
