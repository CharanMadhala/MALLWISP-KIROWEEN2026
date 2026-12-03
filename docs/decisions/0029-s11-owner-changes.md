# 0029: S11 owner changes before the I-15 sign-off
Date: 3 December 2026. Status: accepted (owner answers in the S11 session; one combined approval for requirements, design and tasks). Roadmap I-18 to I-23, reminder I-24. Spec: `.kiro/specs/s11-owner-changes`.

The design was locked by decision 0009, with later changes meant for Final Mode. The owner chose to make these changes now, before the I-15 sign-off, so the sign-off tests the app he wants to ship.

## Choices

| Topic | Owner answer | Built |
|---|---|---|
| Brand mark | 1A: a face crop from the approved friendly-wave render through the cutout pipeline | `face` entry (`role: 'brand'`) in `scripts/bix-cutout/config.ts`; files `bix-face-64.webp` and `-128.webp`; generated `src/assets/bix/brand-mark.ts` (kept out of `BIX_MANIFEST`, so the companion and `BixSprite` never offer it). `BrandMark` shows it only once `approved` is true; placeholder until then |
| Product photos: source | Pexels first; Pexels needs a key, so the owner said "pick any other open source images" | Openverse (anonymous). Dev script `scripts/product-photos/` (`npm run photos:fetch`) |
| Product photos: licences | 1A: CC0, Public Domain Mark and CC BY only | Enforced in the script and again in the app schema |
| Product photos: match | 2A: same product type, colour or material where possible; one photo per product, as many as possible | Generic queries (never brand or model words), a relevance filter on titles and tags, and a manual pick pass |
| Product photos: logos | 3A: reject any visible logo, even the product's own brand | Brand and logo words filtered; visual review required |
| Product photos: review | 4: Kiro drops clearly wrong picks, then the owner reviews every photo | See "Open" below |
| Planning speed | 4A: about twice as slow, stops one by one; tune together | `src/features/planning/timing.ts`: stages 1.2 s, one 1 s slot per stop while "Arranging destinations" runs, lane loop 36 s. A three-stop trip runs about 6.6 s |
| Route reveal | 5A: fade and slide in at 50% visible, out below 50%, every time, on phones and laptops | `useRevealOnScroll` (IntersectionObserver); nothing hidden under reduced motion or without the observer; a focused item always shows; never hidden from assistive technology |
| Switch store | 6: Discovery for that item only, with "Back to route" | `returnTo: 'route'` history state; session action `returnToRoute()` restores the discover, start and planning steps with the stored start; falls back to `/start` if no start exists. Choosing a new product still clears a manual order (the store changed) |
| "Screen pointing" | 7: not understood yet | Roadmap reminder I-24 (Proposed) |
| "I've completed this instruction" | 8: remove it | Removed from the panel; "I've reached the checkpoint" is the only forward button. The domain function and the persisted `instructionsDone` field stay so stored sessions still load |
| Phone navigation order | 9: preview both and decide | `design/previews/09-navigate-phone-order.html` (options P pinned and S scrolling, breakpoints 560 and 820). Not built until the owner picks |
| Added stop | 10A: the facility becomes the very next stop and the map goes to it | `insertFacilityStop(..., { position: 'next' })`; `addFacilityStop` uses it; the map switches to the stop's floor and eases the camera to it (`focus` prop on the map renderer). Cheapest insertion stays the default for other callers |
| Completion Bix | 11B: flying Bix glides in, then celebrates with the sparkles | `CelebrateBix`: 900 ms glide (flying pose), squash, sparkles, gentle bob; both poses on the lilac tile; still celebrating pose under reduced motion |

## Open

- **Product photo quality.** The first automatic run found a photo for 205 of 219 products, but most matches were wrong (unrelated scenes, T-shirts for formal shirts, visible logos such as a Salomon wordmark or a Nike swoosh), because Openverse ranks by Flickr tags. Those files were deleted and nothing ships. The owner decides how to continue (see the S11 report).
- Phone navigation layout: option and breakpoint.
- The Bix face crop needs the owner's approval before it shows.
- Planning timing: the owner tries the values.
