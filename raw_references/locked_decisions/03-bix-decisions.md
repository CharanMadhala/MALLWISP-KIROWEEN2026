# 03 - Bix Decisions (Locked)

Feeds `bix.md`.

## 1. Identity

Bix is an original baby-bat companion: curious, intelligent, playful, helpful, friendly. Canonical look is the supplied 3D fuzzy renders (`image_references/bix/Bix_1.jpeg`, `Bix_2.jpeg`, `Bix_3.jpeg`): indigo-violet fur, violet wing membranes, pink-violet inner ears, cream belly, round glasses, large glossy eyes. `Bix_4.jpeg` (flat outlined sticker) is the fallback reference only.

The written palette in `project_idea.md` (blue body, turquoise wings) is superseded by the images. Sampled body tones: about `#5F4679`, `#665A8E`, `#453162`, deep shadow `#2B1F47`, light fur `#8C7AAA`. Belly cream is about `#F3DDB0`.

## 2. Approved pose set v1 (from existing art, no new art needed)

| Pose | Source | Use |
|---|---|---|
| Friendly wave | `Bix_1` | Welcome, greetings |
| Flying wave | `Bix_3` | Welcome hero, planning animation |
| Thinking with tablet | `Bix_2` top-left | AI processing, route planning (with overlay) |
| Flying | `Bix_2` top-right | Planning animation, floor transition |
| Celebrating (arms up, tablet) | `Bix_2` middle | Completion, success |
| Confused (sitting, dropped tablet) | `Bix_2` middle-left | Errors, no match, ambiguous location |
| Pointing | `Bix_2` bottom-left | Navigation directions |
| Resting on branch | `Bix_2` bottom-right | Paused journey, idle |

Composed expressions (no new art): route planning = thinking pose plus route overlay; floor transition = flying pose moving vertically beside a lift door; curious = tilted wave.

The "nine-expression sheet" in the master plan does not exist as a file. This v1 set replaces it. Optional extra poses (curious, route planning, lift) may be generated later with the same generator; prompts and consistency rules go in `bix.md`.

## 3. Asset pipeline (one-time dev script, not runtime)

1. Crop each pose from the sheet (`Bix_2`) and strip baked speech bubbles (`Bix_1`, `Bix_3`).
2. Remove white backgrounds to get transparent edges; manually check fur edges.
3. Export WebP with alpha at two sizes (about 512 px and 1024 px wide), each well under 100 KB.
4. Name files `bix-{pose}-{size}.webp` in `src/assets/bix/`.
5. Keep originals untouched in `raw_references/`.

## 4. Styling to fit the Plinth UI

- Sticker treatment: thick white outline around the cutout plus a hard ink offset shadow, matching the press-base motif. No soft glow.
- Bix appears where useful, not on every screen.
- On the map, Bix is a small sprite at the last confirmed node.

## 5. Animation (Initial Mode)

CSS transforms only: float, bob, tilt, squash on arrival, glide along a path. Wings do not flap because the art is not rigged. Honour reduced motion. Animation must never delay a functional action.

## 6. 3D and rigging

A true 3D Bix (image-to-3D `.glb` in three.js) is an optional Final Mode spike, not planned work. Pass criteria if attempted: file at most 1.5 MB, loads in about one second on a mid-range phone, recognisably Bix from front and side, at least an idle animation, licence allows contest use. Failing that, sprites stay. Building Bix from code primitives is rejected because it would redesign the character.

## 7. Rules

Never recolour, distort, re-proportion or redesign Bix. Never invent expressions that conflict with his personality. Bix's position reflects the last confirmed location, not a live guess. Bix is an original character; do not copy protected characters.
