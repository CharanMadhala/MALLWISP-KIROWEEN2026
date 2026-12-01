Roadmap: I-14
Mode: Initial

> **Status: Awaiting approval.** Owner decisions so far (conversation, 1 December 2026): all eight poses are exported and named by their action; sizes as in `bix.md` section 9; if the background-removal library licence is a problem, stop and ask before switching tools; `Bix_4` stays unused unless a cutout fails review; the owner reviews outputs on a static contact sheet and the sprint stays "In review" until every pose is approved; a `BixSprite` placeholder component is included.

# Requirements Document: S0d Bix Cutout Pipeline

## Introduction

Roadmap I-14. A one-time, dev-only script that turns the approved Bix renders in `raw_references/image_references/bix/` into transparent WebP sprites in `src/assets/bix/`, plus a small `BixSprite` component so screens can use a sprite or a labelled placeholder. Rules: `bix.md` sections 4, 5, 9, 12 and 13; `engineering-practices.md` section 13.

### Objective

Give every later screen (I-13 Welcome, I-07 Assistant and others) real Bix art that is faithful to the approved renders, small enough for the budget, and reviewed by the owner before use.

### Dependencies and blockers

- I-02 (complete).
- New dev dependency: `sharp` only. Licence check done: `@imgly/background-removal-node` is AGPL-3.0 with unverified model terms, so the owner chose `sharp`-only background removal (option B). Recorded in `docs/decisions/` during implementation.
- Source images must exist at the `.gitignore` paths. Verified present: `Bix_1.jpeg`, `Bix_2.jpeg`, `Bix_3.jpeg`, `Bix_4.jpeg`.
- **Source size discrepancy:** `Bix_2.jpeg` is 1600 x 1600, not the 1024 x 1024 stated in `bix.md` section 9. Crop sizes are measured in the design stage and `bix.md` is corrected in the documentation task.

### Out of scope

Redrawing, recolouring or re-proportioning Bix; new poses; `Bix_4` (fallback only); the animation work; the 3D Bix spike (F-05); replacing the brand mark tile and the map Bix disc (follow-ups, see Requirement 8); any change to the originals in `raw_references/`; deploy.

## Requirements

### Requirement 1: Pose catalogue and naming

1. THE pipeline SHALL produce the eight approved poses, each named by its action in kebab-case: `friendly-wave` (Bix_1), `flying-wave` (Bix_3), `thinking`, `flying`, `confused`, `celebrating`, `pointing`, `resting` (the six poses of Bix_2).
2. FILES SHALL be named `bix-{pose}-{size}.webp` in `src/assets/bix/`, for example `bix-friendly-wave-512.webp`.
3. THE crop config SHALL list every pose with its source file, crop box in pixels, and sizes. It SHALL be the only place that names crops.

### Requirement 2: Cleaning the sources

1. SPEECH BUBBLES baked into Bix_1 and Bix_3 SHALL be excluded by the crop box.
2. THE soft ground shadow in Bix_3 (and any in Bix_1) SHALL be cropped away or masked out.
3. THE Apple logo on the tablets in Bix_2 SHALL be filled with the surrounding tablet grey using patch coordinates in the config, and the owner SHALL confirm it is gone.
4. THE white background SHALL be removed, and fur edges, glasses, ear tips and wing tips SHALL show no halo, holes or leftover white fringe on both a light and a night background.

### Requirement 3: Export rules

1. EXPORT SHALL be WebP with alpha, each file under 100 KB, with no upscaling: Bix_1 and Bix_3 poses at 512 and 1024 px wide; Bix_2 poses at 256 px and at native crop width.
2. IF a size would exceed the native crop width, THE script SHALL skip it and report it, not upscale.
3. THE script SHALL fail with a clear message when a file exceeds 100 KB, a source is missing, or a crop box falls outside its source.
4. THE originals in `raw_references/` SHALL never be modified.

### Requirement 4: Command and repeatability

1. `npm run bix:cutout` SHALL replace the current stub, run on Node 24, and be deterministic for the same inputs and config.
2. `sharp` (Apache-2.0) SHALL be the only new dependency, dev-only, and SHALL never be imported from `src/`. **Owner decision: background removal is done with `sharp` alone (flood fill from the border, feathered alpha, white-fringe removal); no AI or AGPL library.** If fur or wing edges fail owner review, the fallback to `@imgly/background-removal-node` (AGPL-3.0) needs a fresh owner decision.
3. THE script SHALL be tested for config validation, the background-removal step (on a synthetic image) and the size and budget rules; the background-removal step is behind a replaceable function so a different method can be swapped in.
4. `npm run bix:cutout` SHALL NOT be part of `ci:build`.

### Requirement 5: Alt text manifest

1. EVERY sprite SHALL have alt text describing the pose and meaning (for example "Bix waving hello"), stored in a typed manifest `src/assets/bix/manifest.ts` generated or checked against the files so a missing or extra entry fails a test.

### Requirement 6: Owner review gate

1. THE script (or a companion command) SHALL generate a static contact sheet `design/previews/bix-cutouts.html` showing every exported file on light, white and night backgrounds with name, size in KB and pixel width. It SHALL use relative links only and is not part of the app build.
2. NO sprite SHALL be treated as approved until the owner says so. Approval SHALL be recorded per pose in the manifest (`approved: boolean`).
3. A rejected pose SHALL be fixed by changing its crop or mask in the config and re-running, without touching other poses.

### Requirement 7: BixSprite component

1. `src/ui/BixSprite` SHALL take `pose` and `size`, render the sprite with its alt text when the pose is approved, and otherwise render a labelled placeholder of the same dimensions (no drawn Bix figure).
2. IT SHALL support decorative use (`alt=""` with `aria-hidden`), lazy loading, and the sticker treatment from `bix.md` section 7 (white outline plus hard ink offset shadow, no soft glow).
3. IT SHALL NOT import from `design/` and SHALL have one unit test for approved and unapproved rendering.

### Requirement 8: Follow-ups (recorded, not built)

1. THE roadmap or spec notes SHALL list: the header and footer brand mark tile (a Bix face crop, needs its own owner-approved crop of an approved pose), the map Bix sprite in `textures.ts`, and use in I-13 and I-07.

### Requirement 9: Documentation and verification

1. DOCUMENTATION SHALL cover the library licence decision, the crop config format, how to re-run, and the corrected Bix_2 size in `bix.md`.
2. VERIFICATION SHALL run on Node 24 only (`node --version` first), report in `docs/testing/s0d-verification.md`, and use the `mallwisp-validation` skill. The sprint is not ticked until the owner has approved all eight poses.

## Acceptance criteria

- All eight poses exist at the required sizes, each under 100 KB, with transparent backgrounds and no visible bubble, shadow, logo or halo.
- `npm run bix:cutout` works on Node 24 and the originals are unchanged (checked by hash before and after).
- The contact sheet opens and shows every file.
- `BixSprite` shows a placeholder for unapproved poses and the sprite for approved ones.
- `typecheck`, `lint` and `test` pass; the manifest test passes.
- The owner has approved each pose.
