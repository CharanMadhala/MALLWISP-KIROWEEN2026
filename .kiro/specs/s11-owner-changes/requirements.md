Roadmap: I-18, I-19, I-20, I-21, I-22, I-23
Mode: Initial Mode. These are owner-requested changes to the locked design (decision 0009), made before the I-15 sign-off by the owner's explicit choice (3 December 2026). Recorded in decision 0029.

# S11 Owner changes before the I-15 sign-off: requirements

Approval flow: one combined approval for requirements, design and tasks (owner answer 12A). Branch `feature/s11-owner-changes`; the owner commits (answer 13).

## 1. Objective

Apply ten owner review changes, grouped by screen, so the I-15 sign-off tests the app the owner wants to ship. One change ("screen pointing" in navigation) is not understood yet and is recorded as a reminder task (I-24), not built.

## 2. User problem

The owner tested the app and found: a placeholder brand mark; placeholder product pictures; a planning scene that moves too fast; a long, static route timeline; a "Switch store" button that sends the shopper back through the start point; a navigation button that does nothing useful; a completion page where Bix does not move; map instructions hidden below the map on phones; and an added facility stop that the shopper cannot see on the map.

## 3. User flow changes

- **Switch store:** Route summary → Switch store → Discovery (only that item, "Back to route") → choose → Route summary. The start point is kept and the planning screen is skipped.
- **Navigation:** "I've reached the checkpoint" is the only forward button. Adding a facility stop makes it the next stop and moves the map to it.

## 4. Functional requirements

### Shell (I-18)
- R1. The brand mark tile in the header and footer shows Bix's face, cropped from the approved friendly-wave render (`Bix_2.jpeg`) through the existing cutout pipeline. Not drawn in code, not recoloured.
- R2. Until the owner approves the face crop, the tile keeps the current labelled placeholder (same rule as every other sprite).

### Product images (I-19)
- R3. Each of the 219 catalogue products gets its own openly licensed photo where a suitable one exists (owner: one photo per product, as many as possible). Products without a suitable photo keep the current placeholder.
- R4. Source: Openverse (`api.openverse.org`, no key; Pexels needs a key and was dropped by the owner). Licences allowed: CC0, Public Domain Mark and CC BY only (owner answer 1A). Never BY-SA, ND or NC.
- R4a. Match level (owner answer 2A): the photo shows the same product type, and the colour or material where possible. Exact brand or model is not required. Brand names are not used as search terms.
- R4b. Photos with any visible brand logo are rejected, even the product's own brand (owner answer 3A).
- R5. No photo is used twice.
- R6. Each photo records its Openverse id, title, source page URL, creator, licence, licence version and licence URL. CC BY photos show a credit ("Photo: {title} by {creator}, CC BY {version}", linked) in the product "Details"; the footer says "Product photos: openly licensed, credits in each product's details".
- R7. Kiro first drops clearly wrong picks, then the owner reviews a contact sheet of all photos before they ship; any photo can be swapped or dropped (owner answer 4).
- R8. Photos load lazily and do not count against the 200 KB initial JS budget. The approved `products.json` is not changed.

### Planning, Screen 5 (I-20)
- R9. The stops slide into their numbered places one by one, about 1 s each, and the whole scene runs about 5 to 7 s for the demo trip (owner answer 4A). The timings are constants in one file so the owner can try other values.
- R10. "Skip animation" still works at any point, and reduced motion shows the final state at once.

### Route summary, Screen 8 (I-21)
- R11. Each floor header, start card, stop card and floor-change pill fades and slides in when at least 50% of it is in the viewport, and fades out when less than 50% is visible. It replays each time (owner answer 5A). On phones and laptops.
- R12. Under reduced motion, or where IntersectionObserver is missing, every item is simply visible.
- R13. Items stay in the accessibility tree and keyboard order at all times; focusing an item that is faded out shows it.
- R14. "Switch store" opens Discovery for that item only, with a "Back to route" action. Choosing a product there and pressing "Back to route" returns to `/route` with the start point kept and without the planning screen. "Back to route" without a new choice returns with the old choice kept.

### Navigation, Screens 9 and 10 (I-22)
- R15. "I've completed this instruction" is removed (owner answer 8). "I've reached the checkpoint" is the only forward button. `product.md` is updated.
- R16. A facility stop added during navigation becomes the very next stop (owner answer 10A). The facility instance (for example which washroom) is still the one that adds the least walking as the next stop. The other stops keep their order.
- R17. After a facility stop is added, the map switches to its floor and eases the camera to it.
- R18. Phone layout: two options are built as a static preview for the owner to choose (owner answer 9): instruction panel pinned above the map, or simply above the map; each at the 560 px and 820 px breakpoints. The chosen option is then built. Until the choice is made this requirement is blocked.

### Completion, Screen 12 (I-23)
- R19. Bix glides into the lilac tile in the flying pose, then changes to the celebrating pose with a small squash, and the sparkles play (owner answer 11B). Afterwards he bobs gently. No wing flapping.
- R20. Under reduced motion the celebrating pose is shown still.

### Reminder (not built)
- R21. "Screen pointing in navigation" is added to the roadmap as I-24 (Proposed, needs the owner's explanation).

## 5. UI/UX requirements

Use existing tokens, shared components and the press motif; nothing new in the visual language except the photos and the Bix face. Photo credits sit in the product tile "Details"; the footer honesty area has a short photo note. The route reveal uses the screen-change easing and duration tokens.

## 6. Data requirements

- New generated file `src/assets/products/photos.json`: product id → file name, Openverse id, title, source URL, creator, creator URL, licence, version, licence URL, query, approved. Image files in `public/products/{productId}.webp`.
- No secret is needed (Openverse anonymous access, about 1 request per second).
- `products.json`, stores and the graph are not changed.

## 7. AI responsibilities

None. No AI is used in this sprint.

## 8. Edge cases

- Openverse throttles or fails: the script waits and retries a bounded number of times, caches results and can be resumed.
- A photo fails to load in the app: the placeholder is shown.
- Switch store for an item that left the list: Discovery opens normally.
- Facility stop when no stop remains, or the limit is reached: existing messages stay.
- Route summary list shorter than the viewport: everything is visible and nothing animates out.

## 9. Acceptance criteria

1. Header and footer show the approved Bix face, or the placeholder while not approved.
2. Products with a suitable photo show it on Discovery and in Compare; only CC0, PDM or CC BY photos; every CC BY photo has a credit; no duplicates; no visible logos; the owner approved the contact sheet.
3. Planning stops appear one by one; skip and reduced motion work.
4. Route items reveal and hide at the 50% line; reduced motion shows all; keyboard focus never lands on an invisible item.
5. Switch store → choose → Back to route lands on `/route` with the same start and the new store.
6. The navigation panel has no "I've completed this instruction" button.
7. An added facility stop is next in the order and the map shows its floor.
8. The phone navigation layout matches the option the owner picked.
9. Completion shows the glide, swap and sparkles; reduced motion shows the still pose.
10. `ci:build`, `check:sizes` and the affected e2e tests pass; initial JS stays at or under 200 KB.

## 10. Dependencies

I-14 (cutout pipeline), I-08 (discovery), I-10 (planning, route summary), I-11 (navigation), I-12 (completion), F-01 motion (screen-change tokens, camera ease). Owner inputs: the photo review (R7), the face crop review (R2), the layout choice (R18).
