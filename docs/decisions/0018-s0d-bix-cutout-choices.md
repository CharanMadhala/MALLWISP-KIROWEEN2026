# 0018: S0d Bix cutout choices

Status: accepted by the owner, 1 December 2026. Sprint S0d (`s0d-bix-cutouts`), roadmap I-14.

## Decisions

1. **Background removal with `sharp` only.** `@imgly/background-removal-node` (the candidate in `bix.md`) is licensed AGPL-3.0, with a commercial licence on request, and the terms of its model files were not verified. The owner chose option B: flood-fill matte, soft alpha, colour rebuild from solid neighbours, no AI model and no new licence question. Fallback to the AGPL library would need a new owner decision. `sharp` (Apache-2.0) is the only new dependency, dev only.
2. **All eight poses, named by action:** `friendly-wave`, `flying-wave`, `thinking`, `flying`, `confused`, `celebrating`, `pointing`, `resting`. Files are `bix-{pose}-{width}.webp` (kebab-case, no spaces).
3. **Source mapping corrected.** The old `bix.md` mapping was wrong. Real: `Bix_1` flying wave (1600 px), `Bix_2` friendly wave (1600 px), `Bix_3` six-pose sheet (1024 px), `Bix_4` flat sticker (unused). `bix.md` is corrected.
4. **Backgrounds.** The owner approved all eight poses on **white and soft lilac only**, because the poses show small flaws on night. Exception: the four poses used on the midnight screens, friendly-wave and flying-wave (Welcome), flying and thinking (Planning scene), were reworked (edge colour rebuilt, white lens areas cleared) and then approved on night as well. The manifest carries `approved`, `nightCandidate` and `nightApproved`, and `BixSprite` shows a placeholder for a pose not approved on its `surface`.
5. **No upscaling.** The friendly wave is 978 px wide natively, so only its 512 file exists; thinking is 243 px wide natively, so its file is 243. Sizes that would upscale are skipped and reported.
6. **Resting pose.** Kept with its branch and tree trunk as in the source sheet (the trunk is cut flat by the sheet edge). Owner approved it as is.
7. **Tablet logos.** The Apple logos on the thinking and celebrating tablets are covered by a flat grey patch from the surrounding tablet colour; the owner confirmed they are gone.
8. **Not built here (follow-ups):** the header and footer brand mark tile (needs its own owner-approved face crop), the map Bix marker in `src/features/navigation/map/three/textures.ts`, and use of the sprites in I-13 (Welcome) and I-07 (Assistant).

## Known small flaws on night (accepted)

A small white glare sliver at the edge of one lens on thinking and pointing, and a tiny speck between the ears on thinking. Removing them would also remove the eye highlights.

## Consequences

Screens must pass `surface="night"` to `BixSprite` on midnight panels and may use only friendly-wave, flying-wave, flying and thinking there. Any other pose on night is a design change for Final Mode (F-01).
