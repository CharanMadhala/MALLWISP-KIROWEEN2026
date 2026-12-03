---
inclusion: auto
name: bix
description: Bix the baby-bat mascot: identity, personality, appearance, approved poses and expressions, animation states, asset pipeline, placement, communication style and restrictions. Use when working on Bix, mascot art, welcome or planning visuals, empty or error states, speech bubbles or map markers.
---

# Bix Character Guidelines

Single source of truth for everything about Bix. Where Bix appears in journeys comes from `product.md`; visual consistency comes from `design-system.md` and `design-system-screens.md`. Locked decisions: `raw_references/locked_decisions/03-bix-decisions.md`.

## 1. Identity and personality

Bix is MallWisp's original baby-bat shopping and navigation companion: **curious, intelligent, playful, helpful, friendly**. He wears round glasses and carries a tablet, which reinforces "smart guide". He is encouraging, never pushy; he celebrates small wins; he is honest when something is unclear ("I'm not sure, can you help me?") and never claims knowledge of the user's live position.

## 2. Visual references

Authoritative: the 3D fuzzy renders in `raw_references/image_references/bix/`.
- `Bix_1.jpeg` (1600 x 1600): flying wave, speech bubble "Hi, I'm Bix!", soft floating shadow
- `Bix_2.jpeg` (1600 x 1600): friendly wave (standing), speech bubble "Hi, I'm Bix!", soft ground shadow
- `Bix_3.jpeg` (1024 x 1024): six-pose sheet (thinking with tablet, flying, confused/sitting with dropped tablet, arms-up celebration with tablet, pointing, sleeping on a branch)
- `Bix_4.jpeg`: flat outlined sticker with thick navy outlines and a tablet. Fallback reference only.

The older master-plan description (blue body, turquoise wings, pale belly, "nine-expression reference sheet") is superseded; the nine-expression sheet does not exist as a file.

## 3. Appearance, anatomy and colour

- Rounded baby proportions: large head relative to body, big ears with pink-violet inner surface, tufted fur on the crown, large glossy eyes with violet irises, small nose, small fangs inside a wide happy mouth.
- Round, thick-framed glasses in a slightly darker violet.
- Fur: indigo-violet with a soft fuzzy texture. Wing membranes: lighter violet with darker veins. Belly: cream.
- Sampled tones: body about `#5F4679`, `#665A8E`, `#453162`; shadow `#2B1F47`; light fur `#8C7AAA`; belly cream about `#F3DDB0`.
- These tones match the website palette (`bix-violet`, `night`, `cream`); the palette was derived from them, so Bix looks native to the interface.

## 4. Hard rules

Never redesign, recolour, distort or re-proportion Bix. Never create alternative mascots or unrelated baby-bat designs. Never build Bix from code primitives (that would redesign him). Never copy protected characters. Do not invent expressions or animations that conflict with the personality. Never cover or block a control, and never replace text instructions. Keep the approved reference authoritative; if a new pose is needed, verify it matches the approved design before use.

**Relaxed by decision 0026 (the owner asked for a more alive Bix):** Bix may appear as a site-wide companion that reacts to the state of the app (section 6A), not only in fixed spots, and he is no longer limited to "a user need only": a small idle presence is allowed. The companion always uses the approved sprites (section 5) and the night rule in the manifest.

## 5. Approved pose and expression catalogue (v1)

| Pose | Source | Meaning | Use |
|---|---|---|---|
| Friendly wave | `Bix_2` | Welcome, greeting | Welcome, session start, resume |
| Flying wave | `Bix_1` | Energetic hello | Welcome hero, planning intro |
| Thinking with tablet | `Bix_3` top-left | Processing, deciding | AI extraction, matching, location resolving |
| Flying | `Bix_3` top-right | Moving, travelling | Planning animation, floor transition |
| Celebrating | `Bix_3` middle | Success | Journey completion, purchase done, route ready |
| Confused | `Bix_3` middle-left | Not sure | No match, ambiguous location, error |
| Pointing | `Bix_3` bottom-left | Direction | Navigation instructions, "this is you" |
| Resting on a branch | `Bix_3` bottom-right | Idle, waiting | Paused journey, empty states |

**Composed expressions (no new art):**
- *Route planning* = thinking pose plus a route-line overlay or map card.
- *Floor transition* = flying pose moving vertically in front of a lift door.
- *Curious / imagining* = friendly wave tilted slightly with a question-mark or sparkle accent.

**Animation state mapping:** idle (resting or gentle float), welcome (wave), thinking (thinking pose), excited (flying wave or celebrating), explaining or guiding (pointing), confused (confused), celebrating (celebrating), waiting (resting).

**Optional extra poses** (curious, route planning, lift) may be generated later by the owner with the same generator: use the existing renders as style reference, keep proportions, glasses, belly shape and colours identical, plain white background, one pose per image, no text or speech bubbles, full body visible.

## 6. Where Bix appears and where he does not

| Context | Bix |
|---|---|
| 1 Welcome | Friendly wave or flying wave as hero |
| 2 Assistant | Thinking while the AI works; confused on unclear input |
| 3 Editable list | Small, only if it helps; otherwise absent |
| 4 Discovery | Small helper presence; confused on "no match" |
| 5 Planning | Flying along the progress path; lift motif at floor changes |
| 7 Location | Confused when ambiguous; pointing at the matched landmark |
| 8 Route summary | Optional small thinking or pointing pose |
| 9 Navigation | Map sprite at the last confirmed node; pointing in the instruction panel for turn guidance (can use his hands to show direction) |
| 10 Pause | Resting |
| 11 Store arrival | Welcome wave or celebrating on purchase |
| 12 Completion | Flying glide into the lilac tile, then celebrating with sparkles and a gentle bob (S11, decision 0029) |
| Empty states and errors | Confused or thinking, with a plain next action |

Bix does **not** appear on every screen, never blocks controls, and never replaces text instructions.

Bix's map position is the last confirmed position, never a live guess.

## 6A. Site-wide companion (decision 0026)

- **What:** one companion sprite, fixed to a free corner or edge spot of the viewport, that follows app state: welcome and resume wave; thinking while AI work, matching or location resolving runs; confused on no match, ambiguous location or error; pointing for navigation turn guidance; flying for planning and floor transitions; resting when paused and in empty states; celebrating on route ready, purchase and completion. A short bubble (about ten words) appears on a state change only.
- **Never in the way:** the companion takes no pointer events, picks a spot that overlaps no control, sticky or fixed bar or map canvas, re-checks on scroll, resize and layout change, and hides itself when no free spot exists. It is smaller on phones and uses corner spots only.
- **Once only:** if a screen already shows its own Bix sprite, the companion is not rendered.
- **Night rule:** a pose with `nightApproved` in the manifest may sit on a dark background; any other pose sits on a light tile whenever the background under it is dark.
- **Motion:** JavaScript-driven motion (float, bob, tilt, glide to another free spot, looking around) is allowed strictly where it enhances the look, never delays an action, and is static under `prefers-reduced-motion`. Still no wing flapping and no rigging (section 10).
- **Hide Bix:** a "Hide Bix" switch in the footer and in the navigation "More actions" sheet hides the companion and in-screen sprites. It persists in `localStorage['mallwisp.bix.v1']`, survives Start over, and the map position marker stays (it is functional).
- **On hold:** a real 3D model (section 11) and a Rive or Lottie rig need owner-supplied assets and approval. A 2.5D three.js card preview of the same sprites exists on a dev page only.

## 7. Placement, size and composition

- Sticker treatment: thick white outline plus a hard ink offset shadow, echoing the press base. No soft glow.
- Hero size on welcome: large, anchored to a corner of the hero; on mobile about one third of the viewport height.
- Inline size on cards and panels: 56-96px tall; on the map: 32-48px sprite with a ring.
- Speech bubbles: outlined, hard offset shadow, short text (about ten words), placed beside, never over, controls.
- Keep consistent scale for the same context across screens; avoid cropping the glasses or face.

## 8. Communication style

Short, warm, specific. Examples: "Let's find your running shoes!", "I'm checking the catalogue...", "Hmm, I couldn't find that in the demo catalogue.", "Take the lift to the second floor, then tell me when you arrive.", "Great, I'll note that you've reached the checkpoint." Never promise live inventory, live prices or tracking. Never blame the user.

## 9. Asset pipeline (one-time dev script, owner-reviewed)

Built in sprint S0d (I-14): `scripts/bix-cutout/` (run with `npm run bix:cutout`, dev only, never imported from `src/`). Background removal uses `sharp` and plain pixel maths only (owner decision, decision 0018: `@imgly/background-removal-node` is AGPL-3.0, so it is not used). **The owner reviews every output before it is used.** Re-run the whole set or one pose (`npm run bix:cutout -- --pose thinking`); `-- --measure` prints component boxes for pinning crops.

How it works and the rules:
- **Config:** `scripts/bix-cutout/config.ts` is the only place that names crops: pose, source file, crop box, erase shapes, logo patches, `neutral` (grey shadow removal), `holes` (white seen through glasses), `edgeClean`, sizes, alt text. Sources: `Bix_1` flying wave, `Bix_2` friendly wave, `Bix_3` the six-pose sheet (1024 px, so crops are about 240 to 550 px wide).
- **Speech bubbles** (`Bix_1`, `Bix_2`) are erased by shape and the component filter. **Ground shadows** are removed (`Bix_2` as colourless pixels, `Bix_1` by crop). **Apple logos** on two tablets in `Bix_3` are patched with the surrounding tablet grey; the owner confirmed they are gone.
- **No upscaling:** a size above the native crop width is skipped and reported. Exports: flying-wave 512 and 1024; friendly-wave 512 only (native 978 px); the sheet poses at 256 (thinking has only its native 243) and at native width.
- **Format and budget:** WebP with alpha, each under 100 KB (quality search 90 down to 60; the script fails if nothing fits).
- **Naming:** `bix-{pose}-{width}.webp` in `src/assets/bix/`, pose names are the action in kebab-case: `friendly-wave`, `flying-wave`, `thinking`, `flying`, `confused`, `celebrating`, `pointing`, `resting`.
- **Brand face (S11, decision 0029):** a `face` crop of `Bix_2` (`role: 'brand'` in the config) is exported as `bix-face-64.webp` and `-128.webp` and listed in the generated `src/assets/bix/brand-mark.ts`, not in `BIX_MANIFEST`. `BrandMark` shows it only after the owner sets `approved: true`.
- **Manifest:** `src/assets/bix/manifest.ts` is generated (alt text, meaning, files, `approved`, `nightCandidate`, `nightApproved`). Only the approval flags are edited by hand, after owner approval. Review sheet: `design/previews/bix-cutouts.html`.
- **Backgrounds (owner decision, 1 December 2026):** all eight poses are approved on **white and soft lilac only**. Only the four poses used on the midnight screens (friendly-wave and flying-wave on Welcome, flying and thinking in the Planning scene) are also approved on **night**. Do not place any other pose on a night surface.
- **Use sprites through `BixSprite`** (`src/ui/BixSprite`): it shows the approved sprite, or a labelled placeholder when the pose is not approved for the given `surface` (`light` by default, `night`).
- **Never modify the originals** in `raw_references/`.
- If a cutout fails review, fix the config and re-run that pose; fall back to the `Bix_4` style only with owner approval.
## 10. Animation (Initial Mode)

CSS transforms and the Web Animations API only: float, bob, tilt, squash on arrival, glide along a path, hop between map nodes. The art is not rigged, so wings do not flap. Honour reduced motion by replacing motion with static poses. Never delay functional actions. JavaScript-scheduled motion (Web Animations API) is allowed for the companion (section 6A). Animation technology beyond that (Rive, other runtimes) is not selected and needs approval.

## 11. 3D option

A true 3D Bix (an image-to-3D `.glb` in three.js) is an optional Final Mode spike, not planned work. Pass criteria: at most 1.5 MB; loads in about a second on a mid-range phone; recognisably Bix from the front and side; at least an idle animation; the licence allows contest use. If it fails, sprites remain.

## 12. Accessibility and reduced motion

Alt text on every sprite; decorative repeats marked as such; no information conveyed only by Bix's pose; reduced-motion users see static poses; ensure contrast of any bubble text.

## 13. Consistency and validation checks

Same colours, glasses, proportions and belly across poses; clean transparent edges; correct pose for the context; no pose used as pure decoration; sizes and outline treatment consistent; file sizes within budget; no recoloured or stretched variants.

## 14. Changing Bix

Update this file only when the owner approves a change to Bix's identity or behaviour, then check affected screens.

## Related files and references

| File | Why it is referenced |
|---|---|
| `product.md` | Where Bix appears in journeys |
| `design-system.md`, `design-system-screens.md` | Colours, sticker styling, motion, layout |
| `documentation-governance.md` | Documenting character and asset decisions |
| `raw_references/image_references/bix/` | Authoritative visual references |
| `raw_references/locked_decisions/03-bix-decisions.md` | Locked decisions |
