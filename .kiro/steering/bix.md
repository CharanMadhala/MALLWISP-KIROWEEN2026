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
- `Bix_1.jpeg`: friendly wave (standing), speech bubble "Hi, I'm Bix!"
- `Bix_2.jpeg`: six-pose sheet (thinking with tablet, flying, confused/sitting with dropped tablet, arms-up celebration with tablet, pointing, sleeping on a branch)
- `Bix_3.jpeg`: flying wave with speech bubble
- `Bix_4.jpeg`: flat outlined sticker with thick navy outlines and a tablet. Fallback reference only.

The older master-plan description (blue body, turquoise wings, pale belly, "nine-expression reference sheet") is superseded; the nine-expression sheet does not exist as a file.

## 3. Appearance, anatomy and colour

- Rounded baby proportions: large head relative to body, big ears with pink-violet inner surface, tufted fur on the crown, large glossy eyes with violet irises, small nose, small fangs inside a wide happy mouth.
- Round, thick-framed glasses in a slightly darker violet.
- Fur: indigo-violet with a soft fuzzy texture. Wing membranes: lighter violet with darker veins. Belly: cream.
- Sampled tones: body about `#5F4679`, `#665A8E`, `#453162`; shadow `#2B1F47`; light fur `#8C7AAA`; belly cream about `#F3DDB0`.
- These tones match the website palette (`bix-violet`, `night`, `cream`); the palette was derived from them, so Bix looks native to the interface.

## 4. Hard rules

Never redesign, recolour, distort or re-proportion Bix. Never create alternative mascots or unrelated baby-bat designs. Never build Bix from code primitives (that would redesign him). Never copy protected characters. Do not invent expressions or animations that conflict with the personality. Use Bix to serve a user need (guidance, feedback, delight), not as decoration on every screen. Keep the approved reference authoritative; if a new pose is needed, verify it matches the approved design before use.

## 5. Approved pose and expression catalogue (v1)

| Pose | Source | Meaning | Use |
|---|---|---|---|
| Friendly wave | `Bix_1` | Welcome, greeting | Welcome, session start, resume |
| Flying wave | `Bix_3` | Energetic hello | Welcome hero, planning intro |
| Thinking with tablet | `Bix_2` top-left | Processing, deciding | AI extraction, matching, location resolving |
| Flying | `Bix_2` top-right | Moving, travelling | Planning animation, floor transition |
| Celebrating | `Bix_2` middle | Success | Journey completion, purchase done, route ready |
| Confused | `Bix_2` middle-left | Not sure | No match, ambiguous location, error |
| Pointing | `Bix_2` bottom-left | Direction | Navigation instructions, "this is you" |
| Resting on a branch | `Bix_2` bottom-right | Idle, waiting | Paused journey, empty states |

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
| 12 Completion | Celebrating |
| Empty states and errors | Confused or thinking, with a plain next action |

Bix does **not** appear on every screen, never blocks controls, and never replaces text instructions.

Bix's map position is the last confirmed position, never a live guess.

## 7. Placement, size and composition

- Sticker treatment: thick white outline plus a hard ink offset shadow, echoing the press base. No soft glow.
- Hero size on welcome: large, anchored to a corner of the hero; on mobile about one third of the viewport height.
- Inline size on cards and panels: 56-96px tall; on the map: 32-48px sprite with a ring.
- Speech bubbles: outlined, hard offset shadow, short text (about ten words), placed beside, never over, controls.
- Keep consistent scale for the same context across screens; avoid cropping the glasses or face.

## 8. Communication style

Short, warm, specific. Examples: "Let's find your running shoes!", "I'm checking the catalogue...", "Hmm, I couldn't find that in the demo catalogue.", "Take the lift to the second floor, then tell me when you arrive.", "Great, I'll note that you've reached the checkpoint." Never promise live inventory, live prices or tracking. Never blame the user.

## 9. Asset pipeline (one-time dev script, owner-reviewed)

Decision: Kiro writes a script (`scripts/bix-cutout/`, run with `npm run bix:cutout`) using an npm background-removal library (candidate `@imgly/background-removal-node`; check its licence in the I-14 spec and keep it a dev-only tool) plus `sharp`. **The owner reviews every output before it is used.**

Known source issues and rules:
- **Crops:** a crop config (pose name, source file, crop box in pixels) lists every pose. `Bix_2.jpeg` is a 1024 x 1024 sheet of six poses, so each crop is only about 330-480 px. `Bix_1.jpeg` and `Bix_3.jpeg` are 1600 x 1600.
- **Speech bubbles:** `Bix_1` and `Bix_3` have baked "Hi, I'm Bix!" bubbles; crop boxes must exclude them.
- **Ground shadow:** `Bix_3` has a soft shadow below the feet; crop above it or mask it out.
- **Apple logo:** the tablets in `Bix_2` show an Apple logo, which is a third-party trademark. The script fills the logo area with the surrounding tablet grey (patch coordinates in the crop config). The owner confirms it is gone.
- **Background removal:** the library removes the white background; check fur edges, glasses and wing tips for halos or holes.
- **No upscaling:** export only at or below the native crop size. Sizes: `Bix_1` and `Bix_3` poses at 512 px and 1024 px wide; `Bix_2` poses at 256 px and their native width (at most about 480 px). Large hero use is limited to the wave poses from `Bix_1` and `Bix_3`.
- **Format and budget:** WebP with alpha, each under 100 KB.
- **Naming:** `bix-{pose}-{size}.webp` in `src/assets/bix/` (for example `bix-wave-512.webp`, `bix-thinking-256.webp`).
- **Alt text** describing the pose and meaning for every file.
- **Placeholders:** until the owner approves the cutouts, screens use a simple labelled placeholder of the same size, so other sprints are not blocked.
- **Never modify the originals** in `raw_references/`.
- If a cutout fails review, fix the crop or mask and re-run; fall back to the `Bix_4` style only with owner approval.

## 10. Animation (Initial Mode)

CSS transforms only: float, bob, tilt, squash on arrival, glide along a path, hop between map nodes. The art is not rigged, so wings do not flap. Honour reduced motion by replacing motion with static poses. Never delay functional actions. Animation technology beyond CSS (Rive, other runtimes) is not selected and needs approval.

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
