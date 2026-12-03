# S11 Owner changes: tasks

Roadmap: I-18, I-19, I-20, I-21, I-22, I-23. Initial Mode. Work on `feature/s11-owner-changes`; the owner commits. Grouped by screen (owner request). Status: in progress. Tasks 4 (photo review), 12 (phone layout) and 15 (sign-off) wait for the owner; task 5 is built but shows no photo until approved photos exist. CompareView got no picture (it never had one; only the product tiles show photos).

- [x] 0. Setup
  - Create branch `feature/s11-owner-changes` from `main` (`78f5153`). Run `npm run ci:build` once as the baseline and record the result.
  - Add I-18 to I-24 to `docs/roadmap.md` (I-24 Proposed) and the S11 row to the sprint table.

## Shell (I-18)
- [x] 1. Bix face crop
  - Add the `face` entry to `scripts/bix-cutout/config.ts` and the pose union; run `npm run bix:cutout -- --pose face`; add it to `design/previews/bix-cutouts.html`. Manifest `approved: false`. Tests: config and manifest tests pass.
- [x] 2. BrandMark shows the face when approved
  - Update `BrandMark` and its test (approved and placeholder). **Owner check:** approve the face crop.

## Discovery and product photos (I-19)
- [x] 3. Photo script
  - `scripts/product-photos/` (query builder, Openverse client with licence filter, cache and resume, sharp resize, manifest and review sheet writer); `npm run photos:fetch`; `.cache/` in `.gitignore`. Unit tests with no network.
- [ ] 4. Fetch and review
  - Run the script; Kiro drops clearly wrong picks from the contact sheet; generate `design/previews/product-photos.html`. **Owner check:** review, swap or drop, then approve.
- [x] 5. ProductPhoto in the app
  - `ProductPhoto` component, manifest schema, use in `ProductTile` and `CompareView`, credit in Details, photo note in the footer. Tests: unit for the component and schema; `check:sizes`.

## Planning, Screen 5 (I-20)
- [x] 6. Slower, one-by-one stops
  - `timing.ts`; staggered reveal; `usePlanner` waits for the reveals; lane speed. Tests: planner and view tests updated. **Owner check:** try the timing and say which feels right.

## Route summary, Screen 8 (I-21)
- [x] 7. Reveal on scroll
  - `useRevealOnScroll`, `data-reveal` on timeline items, CSS, focus rule, reduced-motion no-op. Unit test with a fake observer; e2e at 390 px.
- [x] 8. Switch store returns to the route
  - `returnTo` state, Discovery return mode ("Back to route", only that item), `returnToRoute()` session action. Unit and e2e tests.

## Navigation, Screens 9 and 10 (I-22)
- [x] 9. Remove "I've completed this instruction"
  - View, screen handler, domain helper if unused, persisted field kept readable, tests and e2e updated, `product.md` updated.
- [x] 10. Added facility stop is next and the map goes to it
  - `insertFacilityStop` next mode; `addFacilityStop` uses it; map `focus` prop through `ThreeMapRenderer` and `CameraRig`; floor switch. Unit and e2e tests.
- [x] 11. Phone layout options preview
  - `design/previews/09-navigate-phone-order.html` with options P and S at 390 and 768 px. **Owner check:** pick P or S and 560 or 820 px.
- [ ] 12. Build the chosen phone layout
  - CSS in `NavigationScreen.module.css`; e2e layout check (panel above the map) at 390 px. Blocked on task 11.

## Completion, Screen 12 (I-23)
- [x] 13. Bix glides in and celebrates
  - `CelebrateBix` (fly, celebrate with squash and sparkles, bob), reduced-motion path. Unit test and e2e presence check. **Owner check:** look at it.

## Close
- [x] 14. Update affected documentation
  - Decision `docs/decisions/0029-s11-owner-changes.md`; `product.md` (controls table, facility stop rule); `design-system-screens.md` (Screen 8 reveal, Screen 9 phone order, Screen 12 Bix); `bix.md` (face asset, completion motion); `README.md` (photo licences: CC0, PDM, CC BY; credits in the manifest); `docs/testing/s11-verification.md`.
- [ ] 15. Validate sprint and update roadmap
  - Run `npm run ci:build`, `npm run validate:data`, `npm run check:sizes`, and the full `npm run test:e2e` (mobile, desktop, tablet). Compare against the previews at 390 and 1280 px. Tick I-18 to I-23 only where verified and owner-approved; I-24 stays Proposed. Then I-15 starts.
