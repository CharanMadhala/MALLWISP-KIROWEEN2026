Roadmap: I-14
Mode: Initial

> **Status: Awaiting approval.** Requirements approved by the owner (1 December 2026), with the owner decision to remove backgrounds with `sharp` only.

# Design Document: S0d Bix Cutout Pipeline

## 1. Facts found while designing (correct the docs)

I opened all four sources. The file-to-pose mapping in `bix.md` section 2 and section 9 is wrong:

| File | Size | Actual content |
|---|---|---|
| `Bix_1.jpeg` | 1600 x 1600 | **Flying wave.** Baked "Hi, I'm Bix!" bubble (top right), soft grey floating shadow below. |
| `Bix_2.jpeg` | 1600 x 1600 | **Friendly wave** (standing). Same bubble (right), soft ground shadow under the feet. |
| `Bix_3.jpeg` | 1024 x 1024 | **Six-pose sheet**: thinking (top left), flying (top right), confused (middle left), celebrating (middle right), pointing (bottom left), resting on a branch (bottom right). Faint grey cloud noise in the background. |
| `Bix_4.jpeg` | 616 x 632 | Flat sticker (thinking). Unused unless a cutout fails review. |

Consequences:
- Poses are tied to files only through the crop config (Requirement 1.3), so the mapping error costs nothing in code. The documentation task corrects `bix.md`.
- The sheet is 1024 px, so each pose is about 300 to 450 px wide natively. Sizes `256` and `native` apply.
- The friendly wave crop is about 920 px wide, so its 1024 export is skipped (no upscaling) and reported. The 512 export is made. The flying wave crop is wider than 1024, so it gets both.

## 2. Licence decision

`@imgly/background-removal-node` is AGPL-3.0 with unverified model terms, so it is not used. `sharp` (Apache-2.0) is the only new dependency (dev only). Record in `docs/decisions/0018-s0d-bix-cutout-choices.md`. Fallback to the imgly library needs a new owner decision.

## 3. Files

```
scripts/bix-cutout/
  index.mjs              CLI: `npm run bix:cutout` (all poses) or `-- --pose thinking`; `-- --measure` prints component boxes
  config.mjs             the crop config (poses, boxes, erase shapes, logo patches, sizes)
  config-schema.mjs      validation of the config (Zod, already a dependency)
  remove-background.mjs  flood-fill matte, defringe, component filter (pure functions on raw RGBA buffers)
  patch.mjs              Apple-logo patch (fill from a surrounding ring)
  export.mjs             resize without upscaling, WebP quality search under 100 KB
  contact-sheet.mjs      writes design/previews/bix-cutouts.html
  *.test.ts              Vitest tests (synthetic images only, no raw_references needed)
src/assets/bix/          bix-{pose}-{size}.webp, manifest.ts
src/ui/BixSprite/        BixSprite.tsx, BixSprite.module.css, BixSprite.test.tsx
design/previews/bix-cutouts.html   generated contact sheet (not in the app build)
docs/decisions/0018-s0d-bix-cutout-choices.md
docs/testing/s0d-verification.md
```

The Vitest `include` pattern is checked in task 1; if `scripts/` is not covered, the tests live in `src/` with `// @vitest-environment node` or the include is extended minimally (to be shown, not assumed).

## 4. Crop config

```
{
  version: 1,
  originalsDir: 'raw_references/image_references/bix',
  outDir: 'src/assets/bix',
  poses: [{
    pose: 'friendly-wave',                 // kebab-case action name, becomes the file name
    source: 'Bix_2.jpeg',
    crop: { x, y, w, h },                  // pixels in the source
    erase: [ { shape: 'rect' | 'ellipse', x, y, w, h } ],   // painted background-white before matting (bubbles, shadows)
    patches: [ { x, y, w, h } ],           // Apple-logo patches, source coordinates
    keep: 'largest' | 'all',               // connected components to keep (default 'largest')
    sizes: [512, 1024] | [256, 'native'],
    alt: 'Bix waving hello',
    meaning: 'Welcome, greeting'
  }, ...]
}
```

Rules enforced by `config-schema.mjs`: unique pose names; crop inside the source (checked at run time against the real size); sizes unique and positive; `alt` non-empty.

Initial crop strategy per pose (values are measured in task 2 with `--measure` and then pinned in the config; the owner sees them on the contact sheet):

| Pose | Source | Bubble / shadow / logo handling | `keep` |
|---|---|---|---|
| friendly-wave | Bix_2 | Erase the bubble (ellipse plus tail). The bubble and the right ear come close, so the erase shape follows the bubble, not a rectangle. Crop bottom just under the toes to drop the ground shadow, plus an erase band for any shadow left. | largest |
| flying-wave | Bix_1 | Erase the bubble (rect, clear of the ear). Floating shadow lies below the crop and is disconnected, so it also drops out in the component filter. | largest |
| thinking | Bix_3 | Patch the tablet logo. | largest |
| flying | Bix_3 | None. | largest |
| confused | Bix_3 | The dropped tablet sits apart from the body. | all (box kept tight) |
| celebrating | Bix_3 | Patch the raised tablet logo. | largest |
| pointing | Bix_3 | None. | largest |
| resting | Bix_3 | The branch is part of the approved pose and is kept; the trunk is cut by the sheet edge. First attempt: crop the branch with a short feathered end; the owner decides on the contact sheet whether to keep, soften or drop the trunk. | largest |

## 5. Background removal with `sharp` only

`sharp` decodes the crop to raw RGBA. The rest is plain JavaScript on the pixel buffer (pure, deterministic, unit-testable).

1. **Erase**: paint `erase` shapes with the sampled background colour.
2. **Background colour**: median of the crop border pixels.
3. **Matte**: breadth-first fill from every border pixel, expanding to neighbours whose colour distance (Euclidean in RGB) is below a hard threshold `T_hi`. Filled pixels are background. Enclosed whites (eye highlights, glass reflections, the belly highlights) are never reached, so they are kept.
4. **Soft edge**: pixels next to the filled region get alpha from a linear ramp between `T_lo` and `T_hi` of their distance to the background colour, so fur and wing tips fade instead of showing a hard cut.
5. **Defringe**: for partly transparent pixels, estimate the true colour as `(pixel - (1 - alpha) * background) / alpha`, clamped, to remove the white halo.
6. **Component filter**: label opaque components; keep the largest (or all above 0.5% of the largest when `keep: 'all'`). This removes bubble remnants, shadow specks and neighbouring poses that bleed into a sheet crop.
7. **Tight trim**: trim transparent borders and add 4 px padding.

Thresholds (`T_lo` about 12, `T_hi` about 40) are starting values, tuned once on the real images and stored in the config, not hidden in code. Poses that need holes opened (an enclosed background area, for example between an arm and the body) use an optional `seeds: [{x, y}]` list of extra fill starts. This is added only if the contact sheet shows a need.

## 6. Apple-logo patch

For each patch rectangle, the fill colour is the median of a 3 px ring around it. The rectangle is painted before matting. Tablet grey has a mild gradient, so the logo is small enough (about 15 px) that a flat fill is acceptable. The owner confirms the logo is gone on the contact sheet; if a patch looks visible, the rectangle or the ring size is adjusted in the config.

## 7. Export

- Resize with `sharp` using Lanczos3, only when the target width is at most the trimmed native width. Otherwise skip and print "skipped: would upscale".
- WebP with alpha, `effort: 6`. Search quality from 90 down to 60 in steps of 5 for the first result under 100 KB (102,400 bytes). If none fits, exit with an error naming the pose and size; the owner then chooses between a smaller size or a quality below 60. The output is never silently degraded.
- File names `bix-{pose}-{size}.webp`; `native` is written with its real pixel width (for example `bix-thinking-338.webp`). Only the exported width appears in the name, so manifest and files match.
- The script hashes each source before and after and fails if any source changed.

## 8. Manifest

`src/assets/bix/manifest.ts` is generated by the script (header "generated, do not edit") from the config and the written files, and contains for each pose: `pose`, `alt`, `meaning`, `approved` (default `false`), and `sizes` (width, file, bytes). Approval is changed by hand per pose after the owner says so, and the generator preserves existing `approved` values on re-run. A test checks that each manifest entry has a file, each file has an entry, and every file is under 100 KB.

## 9. Contact sheet

`contact-sheet.mjs` writes `design/previews/bix-cutouts.html`: one card per pose and size on three backgrounds side by side (white, `night` `#1B1533`, `primary-soft` `#E6DEFF`), with name, pixel width, KB and the approval flag. Images are linked relatively from `../../src/assets/bix/`. This is allowed because `design/` is not part of the app and the contact sheet only links to assets; the app never links to `design/`. It uses the preview CSS tokens by a local inline style block, not by importing app code.

## 10. BixSprite component

```
<BixSprite pose="thinking" size={96} decorative? />
```

- Props: `pose` (union of the eight names), `size` (CSS height in px), `decorative` (boolean), `className`.
- Looks up the pose in `manifest.ts`. If approved, it renders an `<img>` using the largest exported width not above the needed device size (a `srcSet` of the exported widths), `loading="lazy"`, `decoding="async"`, alt text from the manifest (or `alt=""` with `aria-hidden` when decorative).
- If not approved or missing, it renders a labelled placeholder box of the same height with the pose name, so layout is stable, and it never draws a Bix figure.
- Images are imported with Vite asset imports (`new URL(..., import.meta.url)` or `import.meta.glob`), so only used sprites enter the bundle and nothing is loaded from `design/`.
- Sticker treatment as `bix.md` section 7: white outline via a drop-shadow stack and a hard ink offset (`filter: drop-shadow(0 0 0 #fff)` with `drop-shadow(2px 2px 0 var(--ink))`; no blur). Verified visually on the contact sheet and on the component gallery if one exists from S0b.
- No animation here (CSS motion belongs to the screens that use him).

## 11. Testing

- **Unit tests (synthetic images):** matte removes a white border and keeps an enclosed white spot; soft edge produces intermediate alpha; defringe removes a white halo on a dark disc; component filter drops a detached blob and keeps all when asked; patch replaces a dark square on a grey tablet; export skips an upscale and fails over 100 KB; config schema rejects duplicates and out-of-bounds crops.
- **Manifest test:** files and entries agree, size budget holds, alt text present.
- **BixSprite test:** approved renders `<img>` with alt; unapproved renders the placeholder; decorative renders `aria-hidden`.
- **Run on the real images:** `npm run bix:cutout` (manual, owner-visible output on the contact sheet). Raw references are not needed by tests, so CI stays independent of the private folder.
- `typecheck`, `lint`, `test` for touched code; no end-to-end test.

## 12. Edge cases and risks

| Risk | Handling |
|---|---|
| Fur and wing tips leave a pale fringe | Defringe step; owner review on three backgrounds; thresholds tunable per pose |
| Bubble touches the right ear on the friendly wave | Ellipse erase plus component filter; manual box tuning on the contact sheet |
| Ground shadow joins the feet | Crop bottom plus erase band; shadow is soft grey, so it is excluded by the matte threshold where it is faint |
| Sheet background noise | Background colour is sampled per crop, thresholds are above the noise; component filter drops specks |
| 1024 export of the flying wave is over 100 KB | Quality search to 60; if it still fails the script stops and the owner chooses (smaller size or accept a lower quality) |
| Resting pose includes a cut-off tree trunk | Review item; owner decides keep, soften or drop |
| Logo patch visible | Adjust the patch in the config, re-run only that pose (`--pose`) |

## 13. Out of scope (design)

No AI or model, no new poses, no recolouring, no change to `Bix_4`, no change to the brand mark tile or the map Bix disc, no animation.
