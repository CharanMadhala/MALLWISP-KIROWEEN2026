Roadmap: I-14
Mode: Initial

> **Status: Approved by the owner (1 December 2026). All tasks done and verified.** Requirements and design approved by the owner (1 December 2026). Run every command on Node 24 (`node --version` first). Never modify `raw_references/`. Never push or deploy.

# Implementation Plan: S0d Bix Cutout Pipeline

- [x] 1. Set up the dependency and test wiring
  - Check `node --version` is v24.
  - Add `sharp` as a dev dependency only; confirm its licence (Apache-2.0) from the installed package and record it for the decision record.
  - Check whether Vitest's include pattern covers `scripts/**/*.test.ts`; if not, show and apply the smallest change.
  - _Requirements: 4.1, 4.2_

- [x] 2. Config and validation
  - Write `scripts/bix-cutout/config-schema.mjs` (Zod) and `config.mjs` with the eight poses, names, sources (Bix_1 flying-wave, Bix_2 friendly-wave, Bix_3 sheet), sizes, alt text and meaning. Use placeholder crop boxes to be measured in task 4.
  - Tests: duplicate pose names, empty alt, bad sizes, out-of-bounds crop rejected.
  - _Requirements: 1.1, 1.2, 1.3, 5.1_

- [x] 3. Image processing functions (pure, on raw RGBA buffers)
  - `remove-background.mjs`: erase shapes, border background colour, flood-fill matte, soft edge, defringe, component filter, trim with 4 px padding.
  - `patch.mjs`: Apple-logo patch from a surrounding ring.
  - `export.mjs`: resize without upscaling (skip and report), WebP quality search 90 to 60 under 102,400 bytes, clear failure when nothing fits.
  - Tests on synthetic images for each behaviour listed in design section 11.
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3_

- [x] 4. CLI, measurement and first run
  - `index.mjs`: run all poses or `--pose <name>`; `--measure` prints connected-component bounding boxes of each source; hash the sources before and after and fail if changed; exit non-zero on any failure.
  - Use `--measure` to pin the crop boxes, erase shapes (bubbles, shadows) and logo patches in `config.mjs`.
  - Run `npm run bix:cutout` and fix thresholds in the config until outputs look clean on white, night and lilac backgrounds.
  - _Requirements: 3.3, 3.4, 4.1_

- [x] 5. Manifest and contact sheet
  - Generate `src/assets/bix/manifest.ts` (pose, alt, meaning, `approved: false`, sizes with widths, files and bytes), preserving existing `approved` values on re-run.
  - Generate `design/previews/bix-cutouts.html` (three backgrounds, name, width, KB, approval flag, relative links only).
  - Manifest test: files and entries agree, all files under 100 KB, alt text present.
  - _Requirements: 5.1, 6.1, 6.2_

- [x] 6. BixSprite component
  - `src/ui/BixSprite/` with the placeholder for unapproved poses, `srcSet` from the manifest, decorative mode, lazy loading, sticker treatment (no soft glow), Vite asset imports, no import from `design/`.
  - Unit test: approved renders `<img>` with alt; unapproved renders the labelled placeholder; decorative is `aria-hidden`.
  - _Requirements: 7.1, 7.2, 7.3_

- [x] 7. Owner review (checkpoint, blocks completion)
  - Report the contact sheet path, any skipped sizes (for example friendly-wave 1024) and any file that needed a quality below 90.
  - The owner reviews each pose: bubble, shadow and logo gone, no halo on all three backgrounds, proportions untouched, resting-pose trunk decision.
  - Fix rejected poses in the config only and re-run with `--pose`; repeat until the owner approves.
  - Set `approved: true` in the manifest only for poses the owner approved.
  - _Requirements: 6.2, 6.3_

- [x] 8. Update affected documentation
  - Write `docs/decisions/0018-s0d-bix-cutout-choices.md` (licence finding and `sharp`-only choice, file mapping correction, skipped sizes, resting-pose decision).
  - Correct `bix.md` sections 2 and 9 (real file mapping and sizes), and note that the manifest and `BixSprite` are the way to use sprites.
  - Add a short "how to re-run" note in `docs/setup/`.
  - Record the follow-ups: header and footer brand mark tile, map Bix sprite in `textures.ts`, use in I-13 and I-07. Do not build them here.
  - _Requirements: 8.1, 9.1_

- [x] 9. Validate sprint and update roadmap
  - Use the `mallwisp-validation` skill on Node 24: `typecheck`, `lint`, `test`, `build`; run `npm run bix:cutout` once more and check the source hashes are unchanged; open the contact sheet; confirm every approved pose is under 100 KB.
  - Write `docs/testing/s0d-verification.md` with the results, known limitations and anything not run.
  - Tick I-14 in `docs/roadmap.md` only if the owner has approved all eight poses and all checks pass; otherwise leave it In review with the reason.
  - _Requirements: 9.2_
